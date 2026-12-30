/*******************************************************************************
  Adam™ Programming Language

  Copyright © 2026-present tinyBigGAMES™ LLC
  All Rights Reserved.

  https://adamlang.org

  SPDX-License-Identifier: MPL-2.0 WITH AdditionRef-Adam-Runtime-Exception

  This Source Code Form is subject to the terms of the
  Mozilla Public License, v. 2.0. If a copy of the MPL
  was not distributed with this file, You can obtain one
  at https://mozilla.org/MPL/2.0/.

  This file is covered by the Adam Runtime Exception
  (RUNTIME-EXCEPTION.md).
-------------------------------------------------------------------------------
  web_canvas.js - the page's side of System.Web.Canvas.Ext: a frame's drawing,
  sent in one call, put on the canvas; the pictures and fonts it is drawn
  with. web_video.js gives its videos as pictures (addPicture).
*******************************************************************************/

import { view, css, fileOf } from "./web_window.js";

// ---- pictures: a texture, a render texture, a video; the number the program knows it by ----

// source: what the browser draws; smooth 0 .. 2; wrap 0 repeats, 1 ends, 2 mirrors;
// live: it changes by itself; surface: drawn into; tints: copies in a colour; version: how often
// its pixels changed; texture, layer, cube: web_webgl.js's; card, cardLayer: web_webgpu.js's
export const pictures = new Map();
let made = 0;
let fault = "";
const TINTS_KEPT = 32;

export function addPicture(source, width, height, live = false) {
  pictures.set(++made, { source, width, height, live, smooth: 0, wrap: 0, surface: null, tints: new Map(), mirror: null,
    version: 0, texture: null, layer: null, cube: null, card: null, cardLayer: null });
  return made;
}

// What web_webgl.js and web_webgpu.js put here, in a program that has them
export const extra = {
  // drawings of their own, by their numbers from 64 up: (the numbers, where its own begin, how many)
  draws: {},
  // while there is a shader, every drawing goes there: (surface, its number, the numbers, where, how many, the texts)
  shading: null,
  // each one's own: what it has drawn so far is put on the canvas; a surface was made one colour; a
  // picture goes
  rests: [], clears: [], drops: [],
};
export const rest = () => { for (const act of extra.rests) act(); };
view.onShow.push(rest);

// What was made of its pixels as they were is of no use any more
export function changed(picture) {
  picture.version++;
  picture.tints.clear();
  picture.mirror = null;
}

export function canvasOf(width, height) {
  const pen = new OffscreenCanvas(Math.max(1, width), Math.max(1, height)).getContext("2d");
  if (pen === null) throw new Error(`the browser has no room for a picture of ${width} x ${height}`);
  return pen;
}

// The picture with a canvas for its source, which can be written into; its pen
export function penOf(picture) {
  if (picture.surface !== null) return picture.surface.pen;
  if (!(picture.source instanceof OffscreenCanvas)) {
    const pen = canvasOf(picture.width, picture.height);
    pen.drawImage(picture.source, 0, 0);
    picture.source.close?.();
    picture.source = pen.canvas;
  }
  return picture.source.getContext("2d");
}

// What a load that failed says; the number is 0
async function loaded(path, load) {
  fault = "";
  try {
    return await load(await fileOf(path));
  } catch (error) {
    fault = error.message;
    return 0;
  }
}
export const PictureFault = () => fault;

async function pictureOf(answer) {
  const blob = await answer.blob();
  if (blob.type.startsWith("image/svg")) {
    // only an image element draws one
    const image = new Image();
    image.src = URL.createObjectURL(blob);
    try {
      await image.decode();
      const pen = canvasOf(image.naturalWidth, image.naturalHeight);
      pen.drawImage(image, 0, 0);
      return addPicture(pen.canvas, pen.canvas.width, pen.canvas.height);
    } finally {
      URL.revokeObjectURL(image.src);
    }
  }
  const bitmap = await createImageBitmap(blob);
  return addPicture(bitmap, bitmap.width, bitmap.height);
}
export async function PictureLoad(path) { return loaded(path, pictureOf); }

export function PictureMake(width, height) {
  const pen = canvasOf(width, height);
  const number = addPicture(pen.canvas, pen.canvas.width, pen.canvas.height);
  const picture = pictures.get(number);
  picture.surface = newSurface(pen, picture);
  return number;
}

// A new one of the same picture, width x height
export function PictureScaled(number, width, height) {
  const pen = canvasOf(width, height);
  pen.imageSmoothingEnabled = true;
  pen.imageSmoothingQuality = "high";
  pen.drawImage(pictures.get(number).source, 0, 0, width, height);
  return addPicture(pen.canvas, width, height);
}

// `pixels` are the program's own memory: ImageData has a copy
export function PictureWrite(number, x, y, width, height, pixels) {
  const picture = pictures.get(number);
  if (picture === undefined || width <= 0 || height <= 0) return;
  penOf(picture).putImageData(new ImageData(new Uint8ClampedArray(pixels), width, height), x, y);
  changed(picture);
}

export function PicturePixels(number) {
  const picture = pictures.get(number);
  if (picture === undefined) return [];
  let pen = canvasOf(picture.width, picture.height);
  if (picture.source instanceof OffscreenCanvas) pen = picture.source.getContext("2d");
  else pen.drawImage(picture.source, 0, 0);
  return pen.getImageData(0, 0, picture.width, picture.height).data;
}

// The picture as a file's bytes; none when the browser writes no such kind
export async function PictureFile(number, kind) {
  const picture = pictures.get(number);
  if (picture === undefined) return new Uint8Array(0);
  const file = await penOf(picture).canvas.convertToBlob({ type: kind });
  return file.type === kind ? new Uint8Array(await file.arrayBuffer()) : new Uint8Array(0);
}

export function PictureDrop(number) {
  const picture = pictures.get(number);
  if (picture === undefined) return;
  if (target === picture) target = null;
  for (const act of extra.drops) act(picture);
  picture.source.close?.();
  pictures.delete(number);
}

// 0 its width, 1 its height
export const PictureSize = (number, what) => {
  const picture = pictures.get(number);
  return picture === undefined ? 0 : what === 0 ? picture.width : picture.height;
};

// The picture in the colour `color` (its alpha aside): each of its pixels times it
function tinted(picture, color) {
  const rgb = color >>> 8;
  if (rgb === 0xffffff) return picture.source;
  const kept = picture.tints.get(rgb);
  if (kept !== undefined) return kept;
  const { width, height } = picture;
  const pen = canvasOf(width, height);
  pen.drawImage(picture.source, 0, 0);
  if (picture.live) {
    // new with every frame: the browser's own way, a little lighter where the picture is half clear
    pen.globalCompositeOperation = "multiply";
    pen.fillStyle = css(rgb * 256 + 255);
    pen.fillRect(0, 0, width, height);
    pen.globalCompositeOperation = "destination-in";
    pen.drawImage(picture.source, 0, 0);
    return pen.canvas;
  }
  const image = pen.getImageData(0, 0, width, height);
  const { data } = image;
  const [red, green, blue] = [rgb >>> 16, (rgb >>> 8) & 255, rgb & 255];
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i] * red / 255;
    data[i + 1] = data[i + 1] * green / 255;
    data[i + 2] = data[i + 2] * blue / 255;
  }
  pen.putImageData(image, 0, 0);
  if (picture.tints.size >= TINTS_KEPT) picture.tints.delete(picture.tints.keys().next().value);
  picture.tints.set(rgb, pen.canvas);
  return pen.canvas;
}

// The picture beside, below and across from its own mirror image, to be repeated
function mirrored(picture, source) {
  if (picture.mirror !== null && picture.mirror.from === source && !picture.live) return picture.mirror.canvas;
  const { width, height } = picture;
  const pen = canvasOf(width * 2, height * 2);
  for (const [across, down] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    pen.setTransform(across, 0, 0, down, across < 0 ? width * 2 : 0, down < 0 ? height * 2 : 0);
    pen.drawImage(source, 0, 0);
  }
  picture.mirror = { from: source, canvas: pen.canvas };
  return pen.canvas;
}

// The part sx, sy, sw, sh of `picture` (a size below 0 turns it round) at 0, 0 of `pen`, dw x dh
function putPart(pen, picture, sx, sy, sw, sh, dw, dh, color) {
  const across = sw < 0;
  const down = sh < 0;
  const wide = Math.abs(sw);
  const high = Math.abs(sh);
  if (wide === 0 || high === 0 || dw === 0 || dh === 0) return;
  const source = tinted(picture, color);
  const alpha = (color & 255) / 255;
  if (alpha !== 1) pen.globalAlpha = alpha;
  pen.imageSmoothingEnabled = picture.smooth > 0;
  if (picture.smooth > 0) pen.imageSmoothingQuality = picture.smooth > 1 ? "high" : "low";
  const turned = across || down;
  if (turned) {
    pen.save();
    pen.transform(across ? -1 : 1, 0, 0, down ? -1 : 1, across ? dw : 0, down ? dh : 0);
  }
  const past = sx < 0 || sy < 0 || sx + wide > picture.width || sy + high > picture.height;
  if (past && picture.wrap !== 1) {
    const pattern = pen.createPattern(picture.wrap === 2 ? mirrored(picture, source) : source, "repeat");
    // null: a video that has no frame to show yet
    if (pattern !== null) {
      pattern.setTransform(new DOMMatrix([dw / wide, 0, 0, dh / high, -sx * dw / wide, -sy * dh / high]));
      pen.fillStyle = pattern;
      pen.fillRect(0, 0, dw, dh);
    }
  } else {
    pen.drawImage(source, sx, sy, wide, high, 0, 0, dw, dh);
  }
  if (turned) pen.restore();
  if (alpha !== 1) pen.globalAlpha = 1;
}

// ---- fonts ----

// family: the browser's name for it; ascent, height: of a line of it, for a size of 1
const fonts = new Map();
let fontsMade = 0;
let lineGap = 2;
const ruler = canvasOf(1, 1);

function addFont(family, face) {
  ruler.font = `100px ${family}`;
  const line = ruler.measureText("M");
  const height = line.fontBoundingBoxAscent + line.fontBoundingBoxDescent;
  fonts.set(++fontsMade, { family, face, ascent: line.fontBoundingBoxAscent / height, size: 100 / height });
  return fontsMade;
}

const newFace = async (source) => {
  const family = `adam-font-${fontsMade + 1}-${Math.floor(performance.now())}`;
  const face = await new FontFace(family, source).load();
  document.fonts.add(face);
  return addFont(`"${family}"`, face);
};
export async function FontLoad(path) { return loaded(path, async (answer) => newFace(await answer.arrayBuffer())); }
export async function FontFrom(bytes) {
  fault = "";
  try {
    return await newFace(bytes.slice().buffer);
  } catch (error) {
    fault = error.message;
    return 0;
  }
}
export function FontDrop(number) {
  const font = fonts.get(number);
  if (font?.face) document.fonts.delete(font.face);
  fonts.delete(number);
}

// The font of that number, the default one when it has none
let plain = null;
function fontOf(number) {
  const font = fonts.get(number);
  if (font !== undefined) return font;
  if (plain === null) plain = fonts.get(addFont("sans-serif", null));
  return plain;
}

function useFont(pen, font, size, spacing) {
  pen.font = `${size * font.size}px ${font.family}`;
  pen.letterSpacing = `${spacing}px`;
}

// The width of the widest line of `text`, `size` high
export function TextWidth(number, text, size, spacing) {
  useFont(ruler, fontOf(number), size, spacing);
  let widest = 0;
  // (the browser puts the spacing after the last character too)
  for (const line of text.split("\n")) if (line !== "") widest = Math.max(widest, ruler.measureText(line).width - spacing);
  return widest;
}
export const TextLineGap = (gap) => { lineGap = gap; };

// ---- where drawing goes: the frame or a picture ----

export const BLENDS = ["source-over", "lighter", "multiply", "screen", "darken", "lighten", "overlay", "difference", "destination-out"];

const newSurface = (pen, picture = null) => ({ pen, picture, base: null, camera: null, scissor: null, blend: 0, saved: false, stale: true });
let frame = null;
// The picture drawn into, null for the frame
let target = null;

// Its pen as its camera, its scissor and its blend say; `stale`: one of them changed
export function settle(surface) {
  const { pen, camera, scissor } = surface;
  if (surface.saved) pen.restore();
  surface.base ??= pen.getTransform();
  pen.save();
  surface.saved = true;
  surface.stale = false;
  if (scissor !== null) {
    pen.beginPath();
    pen.rect(...scissor);
    pen.clip();
  }
  if (camera !== null) {
    pen.translate(camera[0], camera[1]);
    pen.rotate(camera[4]);
    pen.scale(camera[5], camera[5]);
    pen.translate(-camera[2], -camera[3]);
  }
  pen.globalCompositeOperation = BLENDS[surface.blend] ?? BLENDS[0];
  pen.globalAlpha = 1;
  pen.lineCap = "butt";
  pen.lineJoin = "miter";
  pen.miterLimit = 10;
  pen.textAlign = "left";
  pen.textBaseline = "alphabetic";
}

// As it was before the program drew on it
function leave(surface) {
  if (surface.saved) surface.pen.restore();
  Object.assign(surface, { camera: null, scissor: null, blend: 0, saved: false, stale: true });
}

// The surface drawn on now; null when there is none: no frame has begun
export function surfaceNow() {
  if (target !== null) return target.surface;
  if (view.pen === null || !view.drawing) return null;
  frame ??= newSurface(view.pen);
  return frame;
}

view.onEnd.push(() => {
  if (target !== null) leave(target.surface);
  target = null;
  if (frame !== null) leave(frame);
  frame = null;
});

// ---- shapes ----

export const TURN = Math.PI / 180;

// The shape `trace` makes (a pen or a path has the same routines) filled
function fill(pen, color, trace, rule = "nonzero") {
  pen.fillStyle = css(color);
  pen.beginPath();
  trace(pen);
  pen.fill(rule);
}

// Its outline `thick` wide: inside it, outside it below 0
function outline(pen, thick, color, trace) {
  const path = new Path2D();
  trace(path);
  pen.save();
  if (thick > 0) {
    pen.clip(path);
  } else {
    const around = new Path2D();
    around.rect(-1e6, -1e6, 2e6, 2e6);
    around.addPath(path);
    pen.clip(around, "evenodd");
  }
  pen.strokeStyle = css(color);
  pen.lineWidth = Math.abs(thick) * 2;
  pen.miterLimit = 100;
  pen.stroke(path);
  pen.restore();
}

// A shape that has another of its kind inside it, `part(path, inset)`: filled with no thickness,
// else what lies between the two; `room`: how far in there is anything
function nested(pen, thick, color, room, part) {
  fill(pen, color, (path) => {
    part(path, Math.min(0, thick));
    if (thick !== 0 && thick < room) part(path, Math.max(0, thick));
  }, "evenodd");
}

function polygon(path, x, y, sides, radius, turn) {
  for (let i = 0; i < sides; i++) {
    const at = turn + i * 2 * Math.PI / sides;
    if (i === 0) path.moveTo(x + Math.cos(at) * radius, y + Math.sin(at) * radius);
    else path.lineTo(x + Math.cos(at) * radius, y + Math.sin(at) * radius);
  }
  path.closePath();
}

// A slice of a ring (inner 0: of a circle) from `from` to `to`, in degrees
function slice(path, x, y, inner, outer, from, to) {
  const [low, high] = from <= to ? [from, to] : [to, from];
  if (high - low >= 360) {
    path.arc(x, y, outer, 0, 2 * Math.PI);
    if (inner > 0) {
      path.moveTo(x + inner, y);
      path.arc(x, y, inner, 0, 2 * Math.PI, true);
    }
    path.closePath();
    return;
  }
  path.arc(x, y, outer, low * TURN, high * TURN);
  if (inner > 0) path.arc(x, y, inner, high * TURN, low * TURN, true);
  else path.lineTo(x, y);
  path.closePath();
}

// ---- colours that change along a shape ----

const clear = (color) => css(color - (color & 255));
const boards = [];

// The board `index` with nothing on it, wide x high
function board(index, wide, high) {
  const pen = boards[index] ??= canvasOf(1, 1);
  // (a new size clears it and puts its pen back as it began)
  pen.canvas.width = wide;
  pen.canvas.height = high;
  return pen;
}

// How many dots of the canvas `size` units are, along x or y
function dots(pen, size, down) {
  const move = pen.getTransform();
  const scale = down ? Math.hypot(move.c, move.d) : Math.hypot(move.a, move.b);
  return Math.min(4096, Math.max(1, Math.ceil(Math.abs(size) * scale)));
}

function shade(pen, x0, y0, x1, y1, first, last) {
  const change = pen.createLinearGradient(x0, y0, x1, y1);
  change.addColorStop(0, first);
  change.addColorStop(1, last);
  return change;
}

// A rectangle between its corners' colours: its top edge fading down, its bottom edge up
function corners(pen, x, y, width, height, topLeft, bottomLeft, bottomRight, topRight) {
  if (width === 0 || height === 0) return;
  const wide = dots(pen, width, false);
  const high = dots(pen, height, true);
  const row = (index, left, right, first, last) => {
    const part = board(index, wide, high);
    part.fillStyle = shade(part, 0, 0, wide, 0, css(left), css(right));
    part.fillRect(0, 0, wide, high);
    part.globalCompositeOperation = "destination-in";
    part.fillStyle = shade(part, 0, 0, 0, high, first, last);
    part.fillRect(0, 0, wide, high);
    return part;
  };
  const top = row(0, topLeft, topRight, "#000f", "#0000");
  const low = row(1, bottomLeft, bottomRight, "#0000", "#000f");
  top.globalCompositeOperation = "lighter";
  top.drawImage(low.canvas, 0, 0);
  pen.imageSmoothingEnabled = true;
  pen.drawImage(top.canvas, x, y, width, height);
}

// A triangle between its corners' colours: each fades to nothing at the side across from it
function threeColors(pen, points, colors) {
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
  if (width === 0 || height === 0) return;
  const wide = dots(pen, width, false);
  const high = dots(pen, height, true);
  const part = board(0, wide, high);
  part.scale(wide / width, high / height);
  part.translate(-left, -top);
  part.globalCompositeOperation = "lighter";
  for (let i = 0; i < 3; i++) {
    const [x, y] = points[i];
    const [ax, ay] = points[(i + 1) % 3];
    const [bx, by] = points[(i + 2) % 3];
    const long = (bx - ax) ** 2 + (by - ay) ** 2;
    const along = long === 0 ? 0 : ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long;
    const [footX, footY] = [ax + (bx - ax) * along, ay + (by - ay) * along];
    if (footX === x && footY === y) return;
    part.fillStyle = shade(part, x, y, footX, footY, css(colors[i]), clear(colors[i]));
    part.fillRect(left, top, width, height);
  }
  pen.save();
  pen.beginPath();
  points.forEach(([x, y], i) => i === 0 ? pen.moveTo(x, y) : pen.lineTo(x, y));
  pen.closePath();
  pen.clip();
  pen.imageSmoothingEnabled = true;
  pen.drawImage(part.canvas, left, top, width, height);
  pen.restore();
}

// ---- curves ----

// `kind` 0 lines, 1 B-spline, 2 Catmull-Rom, 3 quadratic pieces, 4 cubic pieces, 5 one that
// leaves level and arrives level; the points at `i` of `data`, `count` of them
function curve(pen, kind, data, i, count) {
  const x = (at) => data[i + at * 2];
  const y = (at) => data[i + at * 2 + 1];
  const both = (mix) => [mix(x), mix(y)];
  const bend = (one, two, end) => pen.bezierCurveTo(...both(one), ...both(two), ...both(end));
  if (kind === 1) {
    for (let k = 0; k + 3 < count; k++) {
      if (k === 0) pen.moveTo(...both((p) => (p(0) + 4 * p(1) + p(2)) / 6));
      bend((p) => (2 * p(k + 1) + p(k + 2)) / 3, (p) => (p(k + 1) + 2 * p(k + 2)) / 3,
        (p) => (p(k + 1) + 4 * p(k + 2) + p(k + 3)) / 6);
    }
    return;
  }
  if (kind === 2) {
    for (let k = 0; k + 3 < count; k++) {
      if (k === 0) pen.moveTo(x(1), y(1));
      bend((p) => p(k + 1) + (p(k + 2) - p(k)) / 6, (p) => p(k + 2) - (p(k + 3) - p(k + 1)) / 6, (p) => p(k + 2));
    }
    return;
  }
  pen.moveTo(x(0), y(0));
  if (kind === 0) for (let k = 1; k < count; k++) pen.lineTo(x(k), y(k));
  if (kind === 3) for (let k = 0; k + 2 < count; k += 2) pen.quadraticCurveTo(x(k + 1), y(k + 1), x(k + 2), y(k + 2));
  if (kind === 4) for (let k = 0; k + 3 < count; k += 3) bend((p) => p(k + 1), (p) => p(k + 2), (p) => p(k + 3));
  if (kind === 5) {
    const [wide, high] = [x(1) - x(0), y(1) - y(0)];
    pen.bezierCurveTo(x(0) + wide / 6, y(0), x(0) + wide / 3, y(0), x(0) + wide / 2, y(0) + high / 2);
    pen.bezierCurveTo(x(0) + wide * 2 / 3, y(1), x(0) + wide * 5 / 6, y(1), x(1), y(1));
  }
}

// `job` with 0, 0 at x, y, turned `turn` degrees about ox, oy
function placed(pen, x, y, ox, oy, turn, job) {
  pen.save();
  pen.translate(x, y);
  if (turn !== 0) pen.rotate(turn * TURN);
  if (ox !== 0 || oy !== 0) pen.translate(-ox, -oy);
  job();
  pen.restore();
}

// The borders `first` and `last` of a part `size` long: narrower where there is no room for both
function borders(first, last, size) {
  if (size > first + last) return [first, last];
  const part = first + last === 0 ? 0 : first / (first + last) * size;
  return [part, size - part];
}

// ---- what a frame's drawing is made of: the numbers are the unit's Op ----

// Each: (pen, the numbers, where its own begin, how many, the texts)
export const DRAWS = {
  // x y width height originX originY turn thick color
  1: (pen, d, i) => placedShape(pen, d, i, (path, inset) =>
    path.rect(inset, inset, d[i + 2] - inset * 2, d[i + 3] - inset * 2)),
  // x y width height round thick color
  2: (pen, d, i) => {
    const [x, y, wide, high, round, thick, color] = d.subarray(i, i + 7);
    const radius = Math.min(wide, high) * Math.min(1, Math.max(0, round)) / 2;
    nested(pen, thick, color, Math.min(wide, high) / 2, (path, inset) =>
      path.roundRect(x + inset, y + inset, wide - inset * 2, high - inset * 2, Math.max(0, radius - inset)));
  },
  // x y radiusX radiusY thick color
  3: (pen, d, i) => {
    const [x, y, across, down, thick, color] = d.subarray(i, i + 6);
    if (across <= 0 || down <= 0) return;
    nested(pen, thick, color, Math.min(across, down), (path, inset) => {
      path.moveTo(x + across - inset, y);
      path.ellipse(x, y, across - inset, down - inset, 0, 0, 2 * Math.PI);
    });
  },
  // x y inner outer from to thick color
  4: (pen, d, i) => {
    const [x, y, one, other, from, to, thick, color] = d.subarray(i, i + 8);
    const [inner, outer] = [Math.max(0, Math.min(one, other)), Math.max(one, other)];
    if (from === to || outer <= 0) return;
    const trace = (path) => slice(path, x, y, inner, outer, from, to);
    if (thick === 0) fill(pen, color, trace); else outline(pen, thick, color, trace);
  },
  // x y sides radius turn thick color
  5: (pen, d, i) => {
    const [x, y, count, radius, turn, thick, color] = d.subarray(i, i + 7);
    const sides = Math.max(3, count);
    // a side `thick` further in is a corner this much further in
    const reach = 1 / Math.cos(Math.PI / sides);
    if (radius <= 0) return;
    nested(pen, thick * reach, color, radius, (path, inset) => polygon(path, x, y, sides, radius - inset, turn * TURN));
  },
  // thick color, then points: a closed shape
  6: (pen, d, i, count) => {
    const trace = (path) => {
      for (let k = 2; k + 1 < count; k += 2) if (k === 2) path.moveTo(d[i + k], d[i + k + 1]); else path.lineTo(d[i + k], d[i + k + 1]);
      path.closePath();
    };
    if (d[i] === 0) fill(pen, d[i + 1], trace); else outline(pen, d[i], d[i + 1], trace);
  },
  // fan color, then points: triangles that share the first point, or each two of the one before
  7: (pen, d, i, count) => {
    const x = (k) => d[i + 2 + k * 2];
    const y = (k) => d[i + 3 + k * 2];
    fill(pen, d[i + 1], (path) => {
      for (let k = 2; k < (count - 2) / 2; k++) {
        const first = d[i] === 1 ? 0 : k - 2;
        // all wound one way, so that where two meet there is no seam
        const area = (x(k - 1) - x(first)) * (y(k) - y(first)) - (x(k) - x(first)) * (y(k - 1) - y(first));
        const [second, third] = area >= 0 ? [k - 1, k] : [k, k - 1];
        path.moveTo(x(first), y(first));
        path.lineTo(x(second), y(second));
        path.lineTo(x(third), y(third));
        path.closePath();
      }
    });
  },
  // kind thick color dash space, then points
  8: (pen, d, i, count) => {
    pen.strokeStyle = css(d[i + 2]);
    pen.lineWidth = d[i + 1];
    pen.lineJoin = "round";
    if (d[i + 3] > 0) pen.setLineDash([d[i + 3], d[i + 4]]);
    pen.beginPath();
    curve(pen, d[i], d, i + 5, (count - 5) / 2);
    pen.stroke();
    pen.lineJoin = "miter";
    if (d[i + 3] > 0) pen.setLineDash([]);
  },
  // x y width height across first last
  9: (pen, d, i) => {
    const [x, y, wide, high, across, first, last] = d.subarray(i, i + 7);
    pen.fillStyle = shade(pen, x, y, across === 1 ? x + wide : x, across === 1 ? y : y + high, css(first), css(last));
    pen.fillRect(x, y, wide, high);
  },
  // x y width height, the corners' colours: top left, bottom left, bottom right, top right
  10: (pen, d, i) => corners(pen, ...d.subarray(i, i + 8)),
  // three points, their colours
  11: (pen, d, i) => threeColors(pen, [[d[i], d[i + 1]], [d[i + 2], d[i + 3]], [d[i + 4], d[i + 5]]], d.subarray(i + 6, i + 9)),
  // x y radius inner outer
  12: (pen, d, i) => {
    const [x, y, radius, inner, outer] = d.subarray(i, i + 5);
    if (radius <= 0) return;
    const change = pen.createRadialGradient(x, y, 0, x, y, radius);
    change.addColorStop(0, css(inner));
    change.addColorStop(1, css(outer));
    pen.fillStyle = change;
    pen.beginPath();
    pen.arc(x, y, radius, 0, 2 * Math.PI);
    pen.fill();
  },
  // font text x y originX originY turn size spacing color
  13: (pen, d, i, count, texts) => {
    const [number, text, x, y, ox, oy, turn, size, spacing, color] = d.subarray(i, i + 10);
    if (size <= 0) return;
    const font = fontOf(number);
    placed(pen, x, y, ox, oy, turn, () => {
      useFont(pen, font, size, spacing);
      pen.fillStyle = css(color);
      texts[text].split("\n").forEach((line, k) => pen.fillText(line, 0, font.ascent * size + k * (size + lineGap)));
    });
  },
  // picture, the part of it x y width height, where x y width height, originX originY turn color
  14: (pen, d, i) => {
    const picture = pictures.get(d[i]);
    if (picture === undefined) return;
    placed(pen, d[i + 5], d[i + 6], d[i + 9], d[i + 10], d[i + 11], () =>
      putPart(pen, picture, d[i + 1], d[i + 2], d[i + 3], d[i + 4], Math.abs(d[i + 7]), Math.abs(d[i + 8]), d[i + 12]));
  },
  // picture, the part x y width height, borders left top right bottom, layout, where x y width
  // height, originX originY turn color
  15: (pen, d, i) => {
    const picture = pictures.get(d[i]);
    if (picture === undefined) return;
    const [sx, sy, sw, sh, left, top, right, bottom, layout, x, y, wide, high, ox, oy, turn, color] = d.subarray(i + 1, i + 18);
    // layout 1 has its three parts one below another, 2 side by side
    const cuts = (start, size, first, last, room, whole) => {
      if (whole) return [[start, size, 0, room]];
      const [near, far] = borders(first, last, room);
      return [[start, first, 0, near], [start + first, size - first - last, near, room - near - far],
        [start + size - last, last, room - far, far]];
    };
    const columns = cuts(sx, sw, left, right, layout === 1 ? sw : Math.max(0, wide), layout === 1);
    const rows = cuts(sy, sh, top, bottom, layout === 2 ? sh : Math.max(0, high), layout === 2);
    placed(pen, x, y, ox, oy, turn, () => {
      for (const [fromY, rowHigh, atY, toHigh] of rows) {
        for (const [fromX, columnWide, atX, toWide] of columns) {
          if (columnWide <= 0 || rowHigh <= 0 || toWide <= 0 || toHigh <= 0) continue;
          placed(pen, atX, atY, 0, 0, 0, () => putPart(pen, picture, fromX, fromY, columnWide, rowHigh, toWide, toHigh, color));
        }
      }
    });
  },
  // color: the whole surface that colour, what was there gone
  16: (pen, d, i) => {
    const surface = surfaceNow();
    pen.save();
    pen.setTransform(surface.base);
    pen.globalCompositeOperation = "source-over";
    const [wide, high] = target === null ? [view.width, view.height] : [target.width, target.height];
    pen.clearRect(0, 0, wide, high);
    pen.fillStyle = css(d[i]);
    pen.fillRect(0, 0, wide, high);
    pen.restore();
  },
};

function placedShape(pen, d, i, part) {
  const [x, y, wide, high, ox, oy, turn, thick, color] = d.subarray(i, i + 9);
  const draw = () => nested(pen, thick, color, Math.min(Math.abs(wide), Math.abs(high)) / 2, part);
  if (thick === 0 && turn === 0) {
    pen.fillStyle = css(color);
    pen.fillRect(x - ox, y - oy, wide, high);
  } else {
    placed(pen, x, y, ox, oy, turn, draw);
  }
}

// What is no drawing, but where and how the next is drawn
const SETS = {
  // offsetX offsetY targetX targetY turn zoom
  32: (surface, d, i) => {
    surface.camera = [...d.subarray(i, i + 6)];
    surface.camera[4] *= TURN;
  },
  33: (surface) => { surface.camera = null; },
  34: (surface, d, i) => { surface.scissor = [...d.subarray(i, i + 4)]; },
  35: (surface) => { surface.scissor = null; },
  36: (surface, d, i) => { surface.blend = d[i]; },
};

// What is done whether there is a frame or not
const ACTS = {
  // picture: what is drawn from here on lands in it
  48: (d, i) => {
    if (target !== null) leave(target.surface);
    target = pictures.get(d[i]) ?? null;
    if (target?.surface === null) target = null;
  },
  49: () => {
    if (target !== null) leave(target.surface);
    target = null;
  },
  // picture, how smooth
  50: (d, i) => { const picture = pictures.get(d[i]); if (picture !== undefined) picture.smooth = d[i + 1]; },
  51: (d, i) => { const picture = pictures.get(d[i]); if (picture !== undefined) picture.wrap = d[i + 1]; },
};

// The drawing in the first `count` of `data`: each its number, how many numbers it has, those.
// `joined`: its texts, a 0 character after each
export function CanvasDraw(data, count, joined) {
  const texts = joined.split("\0");
  let i = 0;
  while (i < count) {
    const what = data[i];
    const own = data[i + 1];
    i += 2;
    if (what in extra.draws) {
      extra.draws[what](data, i, own);
    } else if (what in ACTS) {
      if (what < 50) rest();
      ACTS[what](data, i);
    } else {
      const surface = surfaceNow();
      if (surface !== null && what in SETS) {
        // (what a shader or a scene has drawn is held to the scissor it was drawn under)
        if (what === 34 || what === 35) rest();
        SETS[what](surface, data, i);
        surface.stale = true;
      } else if (surface !== null && extra.shading !== null && what !== 16) {
        extra.shading(surface, what, data, i, own, texts);
      } else if (surface !== null) {
        rest();
        if (what === 16) for (const act of extra.clears) act(surface);
        if (surface.stale) settle(surface);
        DRAWS[what](surface.pen, data, i, own, texts);
        if (target !== null) changed(target);
      }
    }
    i += own;
  }
  rest();
}

// How large a surface is, in its own dots: exactly, the frame may end inside one
export const sizeOf = (surface) => (surface.picture === null
  ? [view.width * view.scale, view.height * view.scale] : [surface.picture.width, surface.picture.height]);

// Puts what another script drew for a surface on its canvas: `width` x `height` dots of `source`,
// from the row `top` on
export function putOn(surface, source, top, width, height, blend) {
  if (surface.stale) settle(surface);
  const { pen } = surface;
  const [x, y] = surface.picture === null ? [view.left, view.top] : [0, 0];
  pen.save();
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.globalCompositeOperation = BLENDS[blend] ?? BLENDS[0];
  pen.imageSmoothingEnabled = false;
  pen.drawImage(source, 0, top, width, height, x, y, width, height);
  pen.restore();
  if (surface.picture !== null) changed(surface.picture);
}

// The browser's own pen where drawing goes now, in the units and under the camera of that place
export function CanvasPen() {
  const surface = surfaceNow();
  if (surface === null) return null;
  settle(surface);
  // whoever has it may set what the next drawing would not expect
  surface.stale = true;
  if (target !== null) changed(target);
  return surface.pen;
}

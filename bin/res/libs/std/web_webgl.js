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
  web_webgl.js - the page's side of System.Web.WebGL.Ext: three dimensions,
  meshes and shaders, drawn with WebGL 2 beside the page's canvas and put on it
  in the order of the program's drawing (web_canvas.js, whose list they are in).

  How it works. What is drawn on (the frame, a picture drawn into) has a layer:
  its colours with nothing behind them, and its depth. Drawing opens the layer;
  whatever comes next on the canvas itself puts it there and closes it (rest).
  The depth stays until the surface is made one colour or the frame ends, so a
  second scene of a frame lies right in the first.

  A matrix is 16 numbers, column by column; times(a, b) does a first, then b.
*******************************************************************************/

import { view, fileOf } from "./web_window.js";
import {
  extra, pictures, addPicture, canvasOf, penOf, settle, surfaceNow, sizeOf, putOn, rest as restAll, DRAWS, TURN,
} from "./web_canvas.js";

const SAMPLES = 4;
const NEAR = 0.05;
const FAR = 4000;
// A vertex of the program's own list: its place, its picture's, its normal, its colour
const VERTEX = 12;

let gl = null;
let most = 0;
// Drawn with where there is no picture, no shader
let white = null;
let plain = null;
let bent = null;
let cut = null;
// The program's vertices of this hand-over; a picture's four corners; the places of many
let stream = null;
let corners = null;
let places = null;
let frames = 0;

function begin() {
  if (gl !== null) return;
  const made = new OffscreenCanvas(1, 1).getContext("webgl2",
    { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (made === null) throw new Error("this browser has no WebGL 2, which scenes and shaders are drawn with");
  gl = made;
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.enable(gl.BLEND);
  gl.depthFunc(gl.LEQUAL);
  gl.cullFace(gl.BACK);
  const dot = new Uint8Array([255, 255, 255, 255]);
  white = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, white);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, dot);
  // (a shader's cube picture that was never given one)
  const cube = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube);
  for (let i = 0; i < 6; i++) {
    gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, dot);
  }
  for (const unit of CUBES) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube);
  }
  stream = gl.createBuffer();
  corners = gl.createBuffer();
  places = gl.createBuffer();
  // how many bones fit beside the rest of what a shader is told
  most = Math.min(256, Math.floor((gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS) - 16) / 4));
  plain = newShader("", "");
  cut = newShader("", FRAGMENT_CUT);
}

// ---- matrices ----

const ONE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

function times(a, b) {
  const all = new Float32Array(16);
  for (let row = 0; row < 16; row += 4) {
    for (let at = 0; at < 4; at++) {
      all[row + at] = a[row] * b[at] + a[row + 1] * b[at + 4] + a[row + 2] * b[at + 8] + a[row + 3] * b[at + 12];
    }
  }
  return all;
}

// What normals go through under `m`: its inverse, turned over (of its turning and scaling alone)
function normalsOf(m) {
  const [a, b, c, , d, e, f, , g, h, i] = m;
  const [x, y, z] = [e * i - f * h, f * g - d * i, d * h - e * g];
  const whole = a * x + b * y + c * z;
  const by = whole === 0 ? 0 : 1 / whole;
  return new Float32Array([x * by, y * by, z * by, 0,
    (c * h - b * i) * by, (a * i - c * g) * by, (b * g - a * h) * by, 0,
    (b * f - c * e) * by, (c * d - a * f) * by, (a * e - b * d) * by, 0, 0, 0, 0, 1]);
}

// ---- shaders ----

// The vertex values a shader may take: ShaderLoc's number, the name, the place it is bound to (the
// mesh's buffer of the same number has it), how many numbers a vertex has of it
const FEEDS = [[0, "vertexPosition", 0, 3], [1, "vertexTexCoord", 1, 2], [2, "vertexTexCoord2", 5, 2],
  [3, "vertexNormal", 2, 3], [4, "vertexTangent", 4, 4], [5, "vertexColor", 3, 4],
  [26, "vertexBoneIndices", 7, 4], [27, "vertexBoneWeights", 8, 4], [29, "instanceTransform", 9, 4]];
const TOLD = [[6, "mvp"], [7, "matView"], [8, "matProjection"], [9, "matModel"], [10, "matNormal"], [12, "colDiffuse"],
  [15, "texture0"], [16, "texture1"], [17, "texture2"], [28, "boneMatrices"]];
const LOCS = 30;
const LOC = { mvp: 6, view: 7, projection: 8, model: 9, normal: 10, diffuse: 12, specular: 13, map: 15, bones: 28 };
// The maps of a material that are cubes; the units above its maps are for a shader's own pictures
const CUBES = [7, 8, 9];
const OWN_UNIT = 11;

const VERTEX_300 = `#version 300 es
in vec3 vertexPosition; in vec2 vertexTexCoord; in vec4 vertexColor;
out vec2 fragTexCoord; out vec4 fragColor;
uniform mat4 mvp;
void main() { fragTexCoord = vertexTexCoord; fragColor = vertexColor; gl_Position = mvp*vec4(vertexPosition, 1.0); }`;
const VERTEX_100 = `#version 100
attribute vec3 vertexPosition; attribute vec2 vertexTexCoord; attribute vec4 vertexColor;
varying vec2 fragTexCoord; varying vec4 fragColor;
uniform mat4 mvp;
void main() { fragTexCoord = vertexTexCoord; fragColor = vertexColor; gl_Position = mvp*vec4(vertexPosition, 1.0); }`;
const FRAGMENT_300 = `#version 300 es
in vec2 fragTexCoord; in vec4 fragColor;
out vec4 finalColor;
uniform sampler2D texture0; uniform vec4 colDiffuse;
void main() { finalColor = texture(texture0, fragTexCoord)*colDiffuse*fragColor; }`;
// Nothing but where a picture has something
const FRAGMENT_CUT = `#version 300 es
in vec2 fragTexCoord; in vec4 fragColor;
out vec4 finalColor;
uniform sampler2D texture0;
void main() { if (texture(texture0, fragTexCoord).a == 0.0) discard; finalColor = fragColor; }`;
const FRAGMENT_100 = `#version 100
varying vec2 fragTexCoord; varying vec4 fragColor;
uniform sampler2D texture0; uniform vec4 colDiffuse;
void main() { gl_FragColor = texture2D(texture0, fragTexCoord)*colDiffuse*fragColor; }`;
const vertexBent = (bones) => `#version 300 es
in vec3 vertexPosition; in vec2 vertexTexCoord; in vec4 vertexColor; in vec4 vertexBoneIndices; in vec4 vertexBoneWeights;
out vec2 fragTexCoord; out vec4 fragColor;
uniform mat4 mvp; uniform mat4 boneMatrices[${bones}];
void main() {
  vec4 at = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    at += vertexBoneWeights[i]*(boneMatrices[int(vertexBoneIndices[i])]*vec4(vertexPosition, 1.0));
  }
  fragTexCoord = vertexTexCoord; fragColor = vertexColor; gl_Position = mvp*vec4(at.xyz, 1.0);
}`;

// A shader's text as a browser takes it: one for a desktop (#version 130 and up) becomes 300 es, an
// older one 100, and each says how exact its numbers are; what is wrong in it keeps its own line.
function forBrowser(text) {
  const head = /^[ \t\r\n]*#version[ \t]+(\d+)[^\n]*(\n|$)/.exec(text);
  const number = head === null ? 100 : Number(head[1]);
  // (what it asks of the browser stands above everything else)
  const asked = [];
  const body = (head === null ? text : text.slice(head[0].length)).replace(/^[ \t]*#extension[^\n]*/gm, (line) => {
    asked.push(line);
    return "";
  });
  const next = head === null ? 1 : head[0].split("\n").length;
  const modern = number >= 130;
  let top = `${[modern ? "#version 300 es" : "#version 100", ...asked].join("\n")}\n`;
  top += "precision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp samplerCube;\n";
  if (modern) top += "precision highp sampler2DShadow;\nprecision highp sampler2DArray;\nprecision highp sampler3D;\n";
  return { modern, text: `${top}#line ${next}\n${body}` };
}

function compiled(kind, text) {
  const shader = gl.createShader(kind);
  gl.shaderSource(shader, text);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  const said = gl.getShaderInfoLog(shader) ?? "";
  gl.deleteShader(shader);
  throw new Error((kind === gl.VERTEX_SHADER ? "vertex: " : "fragment: ") + said.replaceAll("\0", "").trim().split("\n")[0]);
}

// "" is the usual one of that kind
function newShader(vertexText, fragmentText) {
  const vertex = vertexText === "" ? null : forBrowser(vertexText);
  const fragment = fragmentText === "" ? null : forBrowser(fragmentText);
  const modern = (fragment ?? vertex)?.modern ?? true;
  const program = gl.createProgram();
  const parts = [];
  try {
    parts.push(compiled(gl.VERTEX_SHADER, vertex?.text ?? forBrowser(modern ? VERTEX_300 : VERTEX_100).text));
    parts.push(compiled(gl.FRAGMENT_SHADER, fragment?.text ?? forBrowser(modern ? FRAGMENT_300 : FRAGMENT_100).text));
    for (const part of parts) gl.attachShader(program, part);
    for (const [, name, at] of FEEDS) gl.bindAttribLocation(program, at, name);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error((gl.getProgramInfoLog(program) ?? "").trim());
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  } finally {
    for (const part of parts) gl.deleteShader(part);
  }
  const shader = { program, names: new Map(), at: [], locs: new Array(LOCS).fill(-1), pictures: new Map() };
  for (const [loc, name] of FEEDS) shader.locs[loc] = gl.getAttribLocation(program, name);
  for (const [loc, name] of TOLD) shader.locs[loc] = nameAt(shader, name);
  gl.useProgram(program);
  // two kinds of picture may never share a unit, not even one that is not used
  for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
    const one = gl.getActiveUniform(program, i);
    if (one.type === gl.SAMPLER_CUBE && one.size === 1) gl.uniform1i(gl.getUniformLocation(program, one.name), CUBES[0]);
  }
  return shader;
}

// The number a uniform is known by, -1 when the shader has none of that name
function nameAt(shader, name) {
  let number = shader.names.get(name);
  if (number === undefined) {
    const at = gl.getUniformLocation(shader.program, name);
    number = at === null ? -1 : shader.at.push(at) - 1;
    shader.names.set(name, number);
  }
  return number;
}

// Where a value of ShaderLoc's goes; null, which WebGL passes over, when the shader has it not
const told = (shader, loc) => shader.at[shader.locs[loc]] ?? null;

const shaders = new Map();
let shadersMade = 0;
let fault = "";

export const ShaderFault = () => fault;
export async function ShaderRead(path) {
  fault = "";
  try {
    return await (await fileOf(path)).text();
  } catch (error) {
    fault = error.message;
    return "";
  }
}
export function ShaderMake(vertexText, fragmentText) {
  begin();
  fault = "";
  try {
    shaders.set(++shadersMade, newShader(vertexText, fragmentText));
    return shadersMade;
  } catch (error) {
    fault = error.message;
    return 0;
  }
}
export function ShaderDrop(number) {
  const shader = shaders.get(number);
  if (shader === undefined) return;
  gl.deleteProgram(shader.program);
  shaders.delete(number);
}
export const ShaderPlace = (number, name) => {
  const shader = shaders.get(number);
  return shader === undefined ? -1 : nameAt(shader, name);
};
export const ShaderFeed = (number, name) => {
  const shader = shaders.get(number);
  return shader === undefined ? -1 : gl.getAttribLocation(shader.program, name);
};

// UniformType's order, and 13 a matrix
const SETTERS = [
  (at, v) => gl.uniform1fv(at, v), (at, v) => gl.uniform2fv(at, v), (at, v) => gl.uniform3fv(at, v),
  (at, v) => gl.uniform4fv(at, v), (at, v) => gl.uniform1iv(at, v), (at, v) => gl.uniform2iv(at, v),
  (at, v) => gl.uniform3iv(at, v), (at, v) => gl.uniform4iv(at, v), (at, v) => gl.uniform1uiv(at, v),
  (at, v) => gl.uniform2uiv(at, v), (at, v) => gl.uniform3uiv(at, v), (at, v) => gl.uniform4uiv(at, v),
  (at, v) => gl.uniform1iv(at, v), (at, v) => gl.uniformMatrix4fv(at, false, v),
];

// ---- pictures ----

const SHOWN = [["NEAREST", "NEAREST"], ["LINEAR", "LINEAR"], ["LINEAR_MIPMAP_LINEAR", "LINEAR"]];
const PAST = ["REPEAT", "CLAMP_TO_EDGE", "MIRRORED_REPEAT"];

// The picture of that number on `unit`, its pixels as they are now
function show(unit, number) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  const picture = pictures.get(number);
  if (picture === undefined) {
    gl.bindTexture(gl.TEXTURE_2D, white);
    return;
  }
  const kind = picture.cube === null ? gl.TEXTURE_2D : gl.TEXTURE_CUBE_MAP;
  const kept = picture.texture ??= { made: gl.createTexture(), version: -1, smooth: -1, wrap: -1 };
  gl.bindTexture(kind, kept.made);
  const now = picture.live ? frames : picture.version;
  const old = kept.version !== now;
  if (old) {
    // a bitmap's pixels have their alpha in them already, a canvas gives them without
    if (picture.source instanceof ImageBitmap) penOf(picture);
    const { source } = picture;
    if (picture.cube !== null) {
      picture.cube.forEach((face, i) =>
        gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, face));
    } else if (source.readyState < 2) {
      // a video that has no frame to show yet
      gl.texImage2D(kind, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    } else {
      gl.texImage2D(kind, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    }
    kept.version = now;
  }
  if (kept.smooth !== picture.smooth || kept.wrap !== picture.wrap) {
    const [smaller, larger] = SHOWN[picture.smooth] ?? SHOWN[0];
    gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, gl[smaller]);
    gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, gl[larger]);
    const past = gl[PAST[picture.cube === null ? picture.wrap : 1] ?? PAST[0]];
    gl.texParameteri(kind, gl.TEXTURE_WRAP_S, past);
    gl.texParameteri(kind, gl.TEXTURE_WRAP_T, past);
  }
  if (picture.smooth > 1 && (old || kept.smooth !== picture.smooth)) gl.generateMipmap(kind);
  kept.smooth = picture.smooth;
  kept.wrap = picture.wrap;
}

extra.drops.push((picture) => {
  if (picture.texture !== null) gl.deleteTexture(picture.texture.made);
  if (picture.layer !== null) {
    if (open === picture.layer) open = null;
    gl.deleteFramebuffer(picture.layer.drawn);
    gl.deleteRenderbuffer(picture.layer.color);
    gl.deleteRenderbuffer(picture.layer.depth);
  }
});

// Where the six faces lie in a picture, in its sixths, quarters and thirds: CubeLayout's numbers
const FACES = {
  1: [1, 6, [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5]]],
  2: [6, 1, [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]]],
  3: [3, 4, [[1, 1], [1, 3], [1, 0], [1, 2], [0, 1], [2, 1]]],
  4: [4, 3, [[2, 1], [0, 1], [1, 0], [1, 2], [1, 1], [3, 1]]],
};

// A cube of picture `number`'s six faces; 0 when it is not laid out so
export function CubeMake(number, layout) {
  const picture = pictures.get(number);
  if (picture === undefined) return 0;
  const { source, width, height } = picture;
  let laid = layout;
  if (laid === 0) {
    const fits = width > height ? [2, 4] : [1, 3];
    laid = fits.find((one) => Math.floor(width / FACES[one][0]) === Math.floor(height / FACES[one][1])) ?? 0;
  }
  if (!(laid in FACES)) return 0;
  const [across, , faces] = FACES[laid];
  const size = Math.floor(width / across);
  if (size === 0) return 0;
  const whole = canvasOf(width, height);
  whole.drawImage(source, 0, 0);
  const made = addPicture(whole.canvas, width, height);
  const cube = pictures.get(made);
  cube.cube = faces.map(([x, y]) => {
    const pen = canvasOf(size, size);
    pen.drawImage(source, x * size, y * size, size, size, 0, 0, size, size);
    return pen.canvas;
  });
  cube.smooth = 1;
  return made;
}

// ---- layers ----

let frameLayer = null;
// The one drawn on, its colours not on the canvas yet
let open = null;

function openLayer(surface, blend) {
  begin();
  // what someone else has drawn comes first
  restAll();
  const { picture } = surface;
  const make = () => ({ width: 0, height: 0, fresh: true, surface: null, blend: 0,
    drawn: gl.createFramebuffer(), color: gl.createRenderbuffer(), depth: gl.createRenderbuffer() });
  const layer = picture === null ? frameLayer ??= make() : picture.layer ??= make();
  const [width, height] = sizeOf(surface).map((size) => Math.max(1, Math.ceil(size - 0.001)));
  gl.bindFramebuffer(gl.FRAMEBUFFER, layer.drawn);
  if (layer.width !== width || layer.height !== height) {
    for (const [buffer, format, place] of [[layer.color, gl.RGBA8, gl.COLOR_ATTACHMENT0],
      [layer.depth, gl.DEPTH24_STENCIL8, gl.DEPTH_STENCIL_ATTACHMENT]]) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, SAMPLES, format, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, place, gl.RENDERBUFFER, buffer);
    }
    Object.assign(layer, { width, height, fresh: true });
  }
  gl.viewport(0, 0, width, height);
  gl.depthMask(true);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | (layer.fresh ? gl.DEPTH_BUFFER_BIT : 0));
  Object.assign(layer, { surface, blend, fresh: false });
  open = layer;
}

// The layer drawn on now, for `surface`. Alpha and Additive are done in it; for another blend what is
// drawn in a row is put on the canvas the canvas's own way.
function ready(surface) {
  const blend = surface.blend > 1 ? surface.blend : 0;
  if (open !== null && (open.surface !== surface || open.blend !== blend)) rest();
  if (open === null) openLayer(surface, blend);
  else putBoard();
  if (surface.blend === 1) gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
  else gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return open;
}

function rest() {
  if (open === null) return;
  putBoard();
  const { surface, width, height, blend, drawn } = open;
  open = null;
  const { canvas } = gl;
  if (canvas.width < width) canvas.width = width;
  if (canvas.height < height) canvas.height = height;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, drawn);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
  gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  putOn(surface, canvas, canvas.height - height, width, height, blend);
}
extra.rests.push(rest);

// Made one colour: nothing is nearer than what comes next
extra.clears.push(({ picture }) => {
  const layer = picture === null ? frameLayer : picture.layer;
  if (layer !== null) layer.fresh = true;
});

view.onEnd.push(() => {
  frames++;
  scene = null;
  useShader(null);
  if (frameLayer !== null) frameLayer.fresh = true;
});

// ---- drawing ----

// The scene that is on: what its camera sees through
let scene = null;
let shading = null;
const enabled = new Set();
let left = new Set();

function useShader(shader) {
  shading = shader;
  extra.shading = shader === null ? null : drawShaded;
}

// Begins a draw with `shader`: everything it is told but its vertices
function tell(shader, model, seen, projection, diffuse, specular) {
  gl.useProgram(shader.program);
  const matrix = (loc, m) => {
    const at = told(shader, loc);
    if (at !== null) gl.uniformMatrix4fv(at, false, m);
  };
  matrix(LOC.mvp, times(times(model, seen), projection));
  matrix(LOC.view, seen);
  matrix(LOC.projection, projection);
  matrix(LOC.model, model);
  if (told(shader, LOC.normal) !== null) matrix(LOC.normal, normalsOf(model));
  gl.uniform4fv(told(shader, LOC.diffuse), shares(diffuse));
  gl.uniform4fv(told(shader, LOC.specular), shares(specular));
  let unit = OWN_UNIT;
  for (const [at, number] of shader.pictures) {
    show(unit, number);
    gl.uniform1i(shader.at[at], unit++);
  }
  left = new Set(enabled);
}

const WHITE = 0xffffffff;
const shares = (color) => [(color >>> 24) / 255, ((color >>> 16) & 255) / 255, ((color >>> 8) & 255) / 255, (color & 255) / 255];

// The vertex value at `at` comes from `buffer`
function feed(at, buffer, count, kind, whole, stride, offset, each = 0) {
  if (at < 0) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.vertexAttribPointer(at, count, kind, whole, stride, offset);
  gl.vertexAttribDivisor(at, each);
  gl.enableVertexAttribArray(at);
  enabled.add(at);
  left.delete(at);
}

// Nothing of the last draw's is left on; a colour no one gave is white
function fed(shader) {
  for (const at of left) {
    gl.disableVertexAttribArray(at);
    enabled.delete(at);
  }
  for (const [loc] of FEEDS) {
    const at = shader.locs[loc];
    if (at < 0 || enabled.has(at)) continue;
    if (loc === 5) gl.vertexAttrib4f(at, 1, 1, 1, 1); else gl.vertexAttrib4f(at, 0, 0, 0, 0);
  }
}

// `count` of the vertices in `buffer`, from `first`, as `kind`
function drawVertices(shader, buffer, kind, first, count) {
  const size = VERTEX * 4;
  const { locs } = shader;
  feed(locs[0], buffer, 3, gl.FLOAT, false, size, 0);
  feed(locs[1], buffer, 2, gl.FLOAT, false, size, 12);
  feed(locs[3], buffer, 3, gl.FLOAT, false, size, 20);
  feed(locs[5], buffer, 4, gl.FLOAT, false, size, 32);
  fed(shader);
  gl.drawArrays(kind, first, count);
}

function solid(on) {
  if (on) { gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); } else { gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); }
}

// Four corners (x, y, u, v each) through `matrix`, flat, with a picture that is on unit 0
function drawFlat(shader, matrix, points, color) {
  solid(false);
  const all = new Float32Array(4 * VERTEX);
  const [red, green, blue, alpha] = shares(color);
  points.forEach(([x, y, u, v], i) => all.set([x, y, 0, u, v, 0, 0, 1, red, green, blue, alpha], i * VERTEX));
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, all, gl.STREAM_DRAW);
  tell(shader, ONE, ONE, matrix, WHITE, WHITE);
  gl.uniform1i(told(shader, LOC.map), 0);
  drawVertices(shader, corners, gl.TRIANGLE_FAN, 0, 4);
}

// ---- a shader over two dimensions ----

// Shapes and text go on a board of their own first, as many as come in a row, and the board through
// the shader; a picture goes through it by itself, so that its texture coordinates are its own. The
// board is as large as the surface, and a shader may well paint each dot it is asked for: where the
// board is empty nothing goes through it (the stencil).
const board = { pen: null, used: false, shader: null, blend: 0, texture: null };

function boardFor(surface) {
  const { width, height } = open;
  board.pen ??= canvasOf(1, 1);
  const { pen } = board;
  if (!board.used) {
    // (a size given anew clears it and puts its pen back as it began)
    pen.canvas.width = width;
    pen.canvas.height = height;
    pen.textAlign = "left";
    Object.assign(board, { used: true, shader: shading, blend: surface.blend });
  }
  const move = surface.pen.getTransform();
  if (surface.picture === null) {
    move.e -= view.left;
    move.f -= view.top;
  }
  pen.setTransform(move);
  return pen;
}

function putBoard() {
  if (!board.used) return;
  board.used = false;
  gl.activeTexture(gl.TEXTURE0);
  board.texture ??= gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, board.texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, board.pen.canvas);
  const whole = [[-1, 1, 0, 0], [-1, -1, 0, 1], [1, -1, 1, 1], [1, 1, 1, 0]];
  gl.enable(gl.STENCIL_TEST);
  gl.clear(gl.STENCIL_BUFFER_BIT);
  gl.stencilFunc(gl.ALWAYS, 1, 255);
  gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
  gl.colorMask(false, false, false, false);
  drawFlat(cut, ONE, whole, WHITE);
  gl.colorMask(true, true, true, true);
  gl.stencilFunc(gl.EQUAL, 1, 255);
  gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
  drawFlat(board.shader, ONE, whole, WHITE);
  gl.disable(gl.STENCIL_TEST);
}

function drawShaded(surface, what, d, i, own, texts) {
  if (surface.stale) settle(surface);
  if (what !== 14) {
    if (!board.used || open?.surface !== surface || board.blend !== surface.blend) ready(surface);
    DRAWS[what](boardFor(surface), d, i, own, texts);
    return;
  }
  const picture = pictures.get(d[i]);
  if (picture === undefined) return;
  const [sx, sy, sw, sh, x, y, wide, high, ox, oy, turn, color] = d.subarray(i + 1, i + 13);
  const layer = ready(surface);
  const move = surface.pen.getTransform();
  const [across, down] = surface.picture === null ? [view.left, view.top] : [0, 0];
  const [w, h] = [layer.width / 2, layer.height / 2];
  const matrix = new Float32Array([move.a / w, -move.b / h, 0, 0, move.c / w, -move.d / h, 0, 0, 0, 0, 1, 0,
    (move.e - across) / w - 1, 1 - (move.f - down) / h, 0, 1]);
  const [cos, sin] = [Math.cos(turn * TURN), Math.sin(turn * TURN)];
  let [from, to] = [sx / picture.width, (sx + Math.abs(sw)) / picture.width];
  let [top, low] = [sy / picture.height, (sy + Math.abs(sh)) / picture.height];
  if (sw < 0) [from, to] = [to, from];
  if (sh < 0) [top, low] = [low, top];
  const corner = (right, under) => {
    const [px, py] = [right * Math.abs(wide) - ox, under * Math.abs(high) - oy];
    return [x + px * cos - py * sin, y + px * sin + py * cos, right === 0 ? from : to, under === 0 ? top : low];
  };
  show(0, d[i]);
  drawFlat(shading, matrix, [corner(0, 0), corner(0, 1), corner(1, 1), corner(1, 0)], color);
}

// ---- meshes ----

// count: its vertices; buffers: what each has, by FEEDS' places; order: the vertices of its triangles
const meshes = new Map();
let meshesMade = 0;

export function MeshMake(count) {
  begin();
  meshes.set(++meshesMade, { count, buffers: [], order: null, orderBuffer: null, wide: false, wires: null, rest: null, moved: null });
  return meshesMade;
}

// (`values` are the program's own memory: WebGL has a copy)
function keep(number, index, values) {
  const mesh = meshes.get(number);
  if (mesh === undefined) return;
  mesh.buffers[index] ??= gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffers[index]);
  gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
  mesh.rest = null;
}
export const MeshFloats = (number, index, values) => keep(number, index, values);
export const MeshBytes = (number, index, values) => keep(number, index, values);
export function MeshOrder(number, values) {
  const mesh = meshes.get(number);
  if (mesh === undefined) return;
  mesh.wide = mesh.count > 65535;
  mesh.order = mesh.wide ? values.slice() : Uint16Array.from(values);
  mesh.orderBuffer ??= gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.orderBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.order, gl.STATIC_DRAW);
}
export function MeshPatch(number, index, offset, bytes) {
  const mesh = meshes.get(number);
  // (6 is raylib's number for the order)
  const order = index === 6;
  const buffer = order ? mesh?.orderBuffer : mesh?.buffers[index];
  if (!buffer) return;
  const kind = order ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER;
  gl.bindBuffer(kind, buffer);
  gl.bufferSubData(kind, offset, bytes);
  if (order) {
    new Uint8Array(mesh.order.buffer, mesh.order.byteOffset, mesh.order.byteLength).set(bytes, offset);
    if (mesh.wires !== null) gl.deleteBuffer(mesh.wires.buffer);
    mesh.wires = null;
  }
  mesh.rest = null;
}
export function MeshDrop(number) {
  const mesh = meshes.get(number);
  if (mesh === undefined) return;
  for (const buffer of [...mesh.buffers, mesh.orderBuffer, mesh.wires?.buffer, mesh.moved?.at, mesh.moved?.normals]) {
    if (buffer) gl.deleteBuffer(buffer);
  }
  meshes.delete(number);
}

// The edges of its triangles, two vertices each
function wiresOf(mesh) {
  if (mesh.wires !== null) return mesh.wires;
  const count = mesh.order === null ? mesh.count : mesh.order.length;
  const edges = new Uint32Array(Math.floor(count / 3) * 6);
  const vertex = (i) => (mesh.order === null ? i : mesh.order[i]);
  for (let i = 0, k = 0; i + 2 < count; i += 3) {
    for (const [from, to] of [[0, 1], [1, 2], [2, 0]]) {
      edges[k++] = vertex(i + from);
      edges[k++] = vertex(i + to);
    }
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, edges, gl.STATIC_DRAW);
  mesh.wires = { buffer, count: edges.length };
  return mesh.wires;
}

// What a buffer of the mesh has, read back once
function readBack(buffer, Kind, count) {
  const all = new Kind(count);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.getBufferSubData(gl.ARRAY_BUFFER, 0, all);
  return all;
}

// The mesh moved by its bones here, for a shader that knows none
function movedBy(mesh, bones) {
  const [at, , normals] = mesh.buffers;
  mesh.rest ??= {
    at: readBack(at, Float32Array, mesh.count * 3),
    normals: normals ? readBack(normals, Float32Array, mesh.count * 3) : null,
    bones: readBack(mesh.buffers[7], Uint8Array, mesh.count * 4),
    shares: readBack(mesh.buffers[8], Float32Array, mesh.count * 4),
  };
  mesh.moved ??= { at: gl.createBuffer(), normals: gl.createBuffer() };
  const still = mesh.rest;
  const turns = [];
  for (let i = 0; i < bones.length; i += 16) turns.push(normalsOf(bones.subarray(i, i + 16)));
  const moved = new Float32Array(mesh.count * 3);
  const turned = new Float32Array(mesh.count * 3);
  for (let v = 0; v < mesh.count; v++) {
    const [x, y, z] = still.at.subarray(v * 3, v * 3 + 3);
    for (let k = v * 4; k < v * 4 + 4; k++) {
      const share = still.shares[k];
      const m = still.bones[k] * 16;
      if (share === 0 || m >= bones.length) continue;
      for (let c = 0; c < 3; c++) {
        moved[v * 3 + c] += share * (bones[m + c] * x + bones[m + 4 + c] * y + bones[m + 8 + c] * z + bones[m + 12 + c]);
      }
      if (still.normals === null) continue;
      const n = turns[m / 16];
      const [nx, ny, nz] = still.normals.subarray(v * 3, v * 3 + 3);
      for (let c = 0; c < 3; c++) turned[v * 3 + c] += share * (n[c] * nx + n[4 + c] * ny + n[8 + c] * nz);
    }
  }
  for (const [buffer, values] of [[mesh.moved.at, moved], [mesh.moved.normals, turned]]) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, values, gl.STREAM_DRAW);
  }
  return mesh.moved;
}

// ---- what the list has of this unit's: the numbers are the unit's ----

// The vertices the drawing that comes next names: VERTEX numbers each
export function SceneVertices(values, count) {
  begin();
  gl.bindBuffer(gl.ARRAY_BUFFER, stream);
  gl.bufferData(gl.ARRAY_BUFFER, values.subarray(0, count * VERTEX), gl.STREAM_DRAW);
}

Object.assign(extra.draws, {
  // a scene begins: its camera's 16, how much it sees up and down (degrees, or units), 1 with no distance
  64: (d, i) => {
    const surface = surfaceNow();
    if (surface === null) { scene = null; return; }
    begin();
    const [wide, high] = sizeOf(surface);
    const aspect = surface.picture === null ? view.width / view.height : wide / high;
    const flat = d[i + 17] === 1;
    const up = flat ? d[i + 16] / 2 : NEAR * Math.tan(d[i + 16] * TURN / 2);
    const far = FAR - NEAR;
    const lens = flat
      ? [1 / (up * aspect), 0, 0, 0, 0, 1 / up, 0, 0, 0, 0, -2 / far, 0, 0, 0, -(FAR + NEAR) / far, 1]
      : [NEAR / (up * aspect), 0, 0, 0, 0, NEAR / up, 0, 0, 0, 0, -(FAR + NEAR) / far, -1, 0, 0, -2 * FAR * NEAR / far, 0];
    // a layer is whole dots, the frame may end inside its last
    const [x, y] = [wide / Math.max(1, Math.ceil(wide - 0.001)), high / Math.max(1, Math.ceil(high - 0.001))];
    const place = [x, 0, 0, 0, 0, y, 0, 0, 0, 0, 1, 0, x - 1, 1 - y, 0, 1];
    scene = { seen: Float32Array.from(d.subarray(i, i + 16)), projection: times(lens, place) };
  },
  65: () => { scene = null; },
  // 1 lines, else triangles; the first of the vertices, how many; a picture or 0
  66: (d, i) => {
    const surface = surfaceNow();
    if (surface === null || scene === null) return;
    const [lines, first, count, picture] = d.subarray(i, i + 4);
    ready(surface);
    solid(true);
    const shader = shading ?? plain;
    show(0, picture);
    tell(shader, ONE, scene.seen, scene.projection, WHITE, WHITE);
    gl.uniform1i(told(shader, LOC.map), 0);
    drawVertices(shader, stream, lines === 1 ? gl.LINES : gl.TRIANGLES, first, count);
  },
  // mesh shader, 1 edges alone, how many of it (0: one), diffuse specular, how many pictures, how many
  // bones, its place's 16; then each picture's map and number, each bone's 16, the 16 of each of many
  67: (d, i) => {
    const surface = surfaceNow();
    const mesh = meshes.get(d[i]);
    if (surface === null || scene === null || mesh === undefined) return;
    ready(surface);
    solid(true);
    const [, number, edges, many, diffuse, specular, maps, bones] = d.subarray(i, i + 8);
    const model = Float32Array.from(d.subarray(i + 8, i + 24));
    let at = i + 24;
    let shader = shaders.get(number) ?? plain;
    const mapsAt = at;
    at += maps * 2;
    const moves = bones === 0 || !mesh.buffers[7] || !mesh.buffers[8] ? null : Float32Array.from(d.subarray(at, at + bones * 16));
    at += bones * 16;
    let moved = null;
    if (moves !== null && told(shader, LOC.bones) === null) {
      if (shader === plain && bones <= most) shader = bent ??= newShader(vertexBent(most), "");
      else moved = movedBy(mesh, moves);
    }
    tell(shader, model, scene.seen, scene.projection, diffuse, specular);
    if (moves !== null && moved === null) gl.uniformMatrix4fv(told(shader, LOC.bones), false, moves);
    let first = false;
    for (let k = 0; k < maps; k++) {
      const slot = d[mapsAt + k * 2];
      show(slot, d[mapsAt + k * 2 + 1]);
      gl.uniform1i(told(shader, LOC.map + slot), slot);
      first ||= slot === 0;
    }
    if (!first) {
      show(0, 0);
      gl.uniform1i(told(shader, LOC.map), 0);
    }
    for (const [loc, , index, count] of FEEDS) {
      if (index === 9) continue;
      let buffer = mesh.buffers[index];
      if (moved !== null && index === 0) buffer = moved.at;
      if (moved !== null && index === 2 && buffer) buffer = moved.normals;
      const bytes = index === 3 || index === 7;
      if (buffer) feed(shader.locs[loc], buffer, count, bytes ? gl.UNSIGNED_BYTE : gl.FLOAT, index === 3, 0, 0);
    }
    if (many > 0 && shader.locs[29] >= 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, places);
      gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from(d.subarray(at, at + many * 16)), gl.STREAM_DRAW);
      for (let k = 0; k < 4; k++) feed(shader.locs[29] + k, places, 4, gl.FLOAT, false, 64, k * 16, 1);
    }
    fed(shader);
    let [kind, count, buffer, size] = [gl.TRIANGLES, mesh.order?.length ?? mesh.count, mesh.orderBuffer,
      mesh.wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT];
    if (edges === 1) {
      const wires = wiresOf(mesh);
      [kind, count, buffer, size] = [gl.LINES, wires.count, wires.buffer, gl.UNSIGNED_INT];
    }
    const copies = Math.max(1, many);
    if (buffer === null) {
      gl.drawArraysInstanced(kind, 0, count, copies);
    } else {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
      gl.drawElementsInstanced(kind, count, size, 0, copies);
    }
  },
  // a shader or 0: what is drawn from here on goes through it
  68: (d, i) => { putBoard(); useShader(shaders.get(d[i]) ?? null); },
  69: () => { putBoard(); useShader(null); },
  // shader, the uniform's number, UniformType's (13 a matrix), then the values
  70: (d, i, own) => {
    const shader = shaders.get(d[i]);
    const at = shader?.at[d[i + 1]];
    if (at === undefined) return;
    putBoard();
    gl.useProgram(shader.program);
    SETTERS[d[i + 2]](at, [...d.subarray(i + 3, i + own)]);
  },
  // shader, the uniform's number, a picture
  71: (d, i) => {
    const shader = shaders.get(d[i]);
    if (shader?.at[d[i + 1]] === undefined) return;
    putBoard();
    shader.pictures.set(d[i + 1], d[i + 2]);
  },
  // shader, a number of ShaderLoc's, where that value goes from here on
  72: (d, i) => {
    const shader = shaders.get(d[i]);
    if (shader !== undefined) shader.locs[d[i + 1]] = d[i + 2];
  },
});

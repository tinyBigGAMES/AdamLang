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
  web_model.js - reads model files for System.Web.WebGL.Ext: glTF 2.0 (.gltf,
  .glb) with its skeleton and animations, and .obj with its .mtl.

  A file becomes one flat model, which the unit then asks for piece by piece:
  meshes with their node's place in them already, materials as raylib's maps,
  the bones of the first skin, and each animation as 60 poses a second, a pose
  being each bone's place, turn and size in the model (10 numbers).

  A matrix is 16 numbers, column by column; times(a, b) does a first, then b.
*******************************************************************************/

import { fileOf } from "./web_window.js";
import { addPicture, canvasOf } from "./web_canvas.js";

const FRAMES = 60;
const MOST_BONES = 256;
// raylib's maps
const MAP = { albedo: 0, metal: 1, normal: 2, rough: 3, shade: 4, glow: 5, height: 6 };
const WHITE = 0xffffffff;

// ---- the little it needs of matrices and turns ----

const ONE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function times(a, b) {
  const all = new Array(16);
  for (let row = 0; row < 16; row += 4) {
    for (let at = 0; at < 4; at++) {
      all[row + at] = a[row] * b[at] + a[row + 1] * b[at + 4] + a[row + 2] * b[at + 8] + a[row + 3] * b[at + 12];
    }
  }
  return all;
}

// `m`, whose last row is 0 0 0 1, undone; one that cannot be is left alone
function undone(m) {
  const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m;
  const [p, q, r] = [e * i - f * h, f * g - d * i, d * h - e * g];
  const whole = a * p + b * q + c * r;
  if (whole === 0) return ONE;
  const n = [p, c * h - b * i, b * f - c * e, 0, q, a * i - c * g, c * d - a * f, 0, r, b * g - a * h, a * e - b * d, 0]
    .map((value) => value / whole);
  return [...n, -(n[0] * x + n[4] * y + n[8] * z), -(n[1] * x + n[5] * y + n[9] * z), -(n[2] * x + n[6] * y + n[10] * z), 1];
}

// A place, a turn (x y z w) and a size, 10 numbers, as a matrix: sized, turned, moved
function matrixOf([tx, ty, tz, x, y, z, w, sx, sy, sz]) {
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + w * z) * sx, 2 * (x * z - w * y) * sx, 0,
    2 * (x * y - w * z) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + w * x) * sy, 0,
    2 * (x * z + w * y) * sz, 2 * (y * z - w * x) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
}

// The other way: what is left when a matrix leans is let go
function placeOf(m) {
  const rows = [[m[0], m[1], m[2]], [m[4], m[5], m[6]], [m[8], m[9], m[10]]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const less = (a, b, by) => a.map((value, k) => value - b[k] * by);
  const size = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    for (let k = 0; k < i; k++) rows[i] = less(rows[i], rows[k], dot(rows[i], rows[k]));
    size[i] = Math.hypot(...rows[i]);
    if (size[i] > 1e-12) rows[i] = rows[i].map((value) => value / size[i]);
  }
  const [a, b, c] = rows;
  if (dot(a, [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]]) < 0) {
    for (let i = 0; i < 3; i++) {
      size[i] = -size[i];
      rows[i] = rows[i].map((value) => -value);
    }
  }
  return [m[12], m[13], m[14], ...turnOf(rows), ...size];
}

function turnOf([a, b, c]) {
  const sums = [a[0] + b[1] + c[2], a[0] - b[1] - c[2], b[1] - a[0] - c[2], c[2] - a[0] - b[1]];
  const largest = sums.indexOf(Math.max(...sums));
  const big = Math.sqrt(Math.max(0, sums[largest] + 1)) / 2;
  const by = big === 0 ? 0 : 0.25 / big;
  if (largest === 0) return [(b[2] - c[1]) * by, (c[0] - a[2]) * by, (a[1] - b[0]) * by, big];
  if (largest === 1) return [big, (a[1] + b[0]) * by, (c[0] + a[2]) * by, (b[2] - c[1]) * by];
  if (largest === 2) return [(a[1] + b[0]) * by, big, (b[2] + c[1]) * by, (c[0] - a[2]) * by];
  return [(c[0] + a[2]) * by, (b[2] + c[1]) * by, big, (a[1] - b[0]) * by];
}

const unit = (values) => {
  const long = Math.hypot(...values) || 1;
  return values.map((value) => value / long);
};

function turnBetween(from, to, share) {
  let near = from.reduce((sum, value, i) => sum + value * to[i], 0);
  const end = near < 0 ? to.map((value) => -value) : to;
  near = Math.abs(near);
  if (near > 0.9995) return unit(from.map((value, i) => value + (end[i] - value) * share));
  const angle = Math.acos(near);
  const [a, b] = [Math.sin((1 - share) * angle) / Math.sin(angle), Math.sin(share * angle) / Math.sin(angle)];
  return from.map((value, i) => value * a + end[i] * b);
}

// Points and directions (three numbers each) through a matrix, in place
function move(points, m) {
  for (let i = 0; i < points.length; i += 3) {
    const [x, y, z] = [points[i], points[i + 1], points[i + 2]];
    for (let c = 0; c < 3; c++) points[i + c] = m[c] * x + m[4 + c] * y + m[8 + c] * z + m[12 + c];
  }
}
function turn(directions, m, count) {
  for (let i = 0; i < directions.length; i += count) {
    const [x, y, z] = [directions[i], directions[i + 1], directions[i + 2]];
    unit([0, 1, 2].map((c) => m[c] * x + m[4 + c] * y + m[8 + c] * z)).forEach((value, c) => { directions[i + c] = value; });
  }
}
function forNormals(m) {
  const n = undone(m);
  return [n[0], n[4], n[8], 0, n[1], n[5], n[9], 0, n[2], n[6], n[10], 0, 0, 0, 0, 1];
}

// ---- files beside a file ----

const beside = (path, name) => (/^(data:|blob:|https?:|\/)/i.test(name) ? name : path.slice(0, path.lastIndexOf("/") + 1) + name);

// A picture that is not there is no reason to have no model: it is told
async function pictureOf(model, name, load) {
  try {
    const bitmap = await createImageBitmap(await load(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
    const pen = canvasOf(bitmap.width, bitmap.height);
    pen.drawImage(bitmap, 0, 0);
    bitmap.close();
    return pen;
  } catch (error) {
    model.notes.push(`the picture '${name}' did not load: ${error.message}`);
    return null;
  }
}
const numbered = (pen) => addPicture(pen.canvas, pen.canvas.width, pen.canvas.height);

const packed = (red, green, blue, alpha = 1) =>
  [red, green, blue, alpha].reduce((sum, part) => sum * 256 + Math.trunc(Math.min(1, Math.max(0, part)) * 255), 0);

// The maps of a material: each its picture (0 none), its colour, its value
const newMaterial = () => ({ maps: new Map([[MAP.albedo, [0, WHITE, 0]], [MAP.metal, [0, WHITE, 0]]]) });
function setMap(material, map, { picture = null, color = null, value = null }) {
  const one = material.maps.get(map) ?? [0, 0, 0];
  if (picture !== null) one[0] = picture;
  if (color !== null) one[1] = color;
  if (value !== null) one[2] = value;
  material.maps.set(map, one);
}

const newModel = () => ({ meshes: [], materials: [], bones: [], undo: [], rest: [], clips: [], notes: [] });
// data: positions 0, texture places 1, normals 2, colours 3, tangents 4, second texture places 5, bones 7, their shares 8
const newMesh = (count, material) => ({ count, material, data: [], order: null });

// ---- glTF ----

const PARTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const KINDS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const LARGEST = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
// What a file may say it cannot be read without, and what of that is read
const READ = new Set(["KHR_mesh_quantization", "KHR_materials_unlit", "KHR_texture_transform"]);

class GLTF {
  constructor(path) { this.path = path; this.buffers = []; this.model = newModel(); }

  async open(bytes) {
    let text = null;
    const first = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (bytes.byteLength >= 12 && first.getUint32(0, true) === 0x46546c67) {
      for (let at = 12; at + 8 <= bytes.byteLength;) {
        const long = first.getUint32(at, true);
        const kind = first.getUint32(at + 4, true);
        const part = bytes.subarray(at + 8, at + 8 + long);
        if (kind === 0x4e4f534a) text = new TextDecoder().decode(part);
        if (kind === 0x004e4942) this.buffers[0] = part;
        at += 8 + long + (4 - long % 4) % 4;
      }
      if (text === null) throw new Error("it is cut short");
    }
    this.file = JSON.parse(text ?? new TextDecoder().decode(bytes));
    for (const need of this.file.extensionsRequired ?? []) {
      if (!READ.has(need)) throw new Error(`it is packed or written with ${need}, which is not read`);
    }
    await Promise.all((this.file.buffers ?? []).map(async ({ uri }, i) => {
      if (uri !== undefined) this.buffers[i] = new Uint8Array(await (await fileOf(beside(this.path, uri))).arrayBuffer());
    }));
    this.nodes = this.file.nodes ?? [];
    this.above = new Array(this.nodes.length).fill(-1);
    this.nodes.forEach((node, i) => (node.children ?? []).forEach((child) => { this.above[child] = i; }));
  }

  // The numbers of an accessor as they are meant: whole numbers that stand for shares of 1 as those
  numbers(index) {
    const accessor = this.file.accessors[index];
    const parts = PARTS[accessor.type];
    const all = new Float64Array(accessor.count * parts);
    const largest = accessor.normalized ? LARGEST[accessor.componentType] : 0;
    const read = (view, offset, kind, count, each, put) => {
      const Kind = KINDS[kind];
      const { buffer, byteOffset = 0, byteStride } = this.file.bufferViews[view];
      const bytes = this.buffers[buffer];
      const step = byteStride ?? Kind.BYTES_PER_ELEMENT * each;
      const cell = new Kind(each);
      const into = new Uint8Array(cell.buffer);
      for (let i = 0; i < count; i++) {
        const from = byteOffset + offset + i * step;
        if (from + into.length > bytes.length) throw new Error("it is cut short");
        into.set(bytes.subarray(from, from + into.length));
        put(i, cell);
      }
    };
    const share = (value) => (largest === 0 ? value : Math.max(-1, value / largest));
    if (accessor.bufferView !== undefined) {
      read(accessor.bufferView, accessor.byteOffset ?? 0, accessor.componentType, accessor.count, parts,
        (i, cell) => cell.forEach((value, k) => { all[i * parts + k] = share(value); }));
    }
    if (accessor.sparse !== undefined) {
      const { count, indices, values } = accessor.sparse;
      const where = [];
      read(indices.bufferView, indices.byteOffset ?? 0, indices.componentType, count, 1, (i, cell) => { where[i] = cell[0]; });
      read(values.bufferView, values.byteOffset ?? 0, accessor.componentType, count, parts,
        (i, cell) => cell.forEach((value, k) => { all[where[i] * parts + k] = share(value); }));
    }
    return all;
  }

  // Where a node lies in the one above it: its 10 numbers
  place(i) {
    const { matrix, translation = [0, 0, 0], rotation = [0, 0, 0, 1], scale = [1, 1, 1] } = this.nodes[i];
    return matrix === undefined ? [...translation, ...rotation, ...scale] : placeOf(matrix);
  }
  local(i) { return this.nodes[i].matrix ?? matrixOf(this.place(i)); }
  world(i) {
    let all = this.local(i);
    for (let up = this.above[i]; up !== -1; up = this.above[up]) all = times(all, this.local(up));
    return all;
  }

  async picture(info) {
    if (info === undefined) return null;
    const index = this.file.textures?.[info.index]?.source;
    if (index === undefined) return null;
    const image = this.file.images[index];
    const name = image.name ?? (image.uri?.startsWith("data:") ? `number ${index}` : image.uri) ?? `number ${index}`;
    return pictureOf(this.model, name, async () => {
      if (image.uri !== undefined) return (await fileOf(beside(this.path, image.uri))).blob();
      const { buffer, byteOffset = 0, byteLength } = this.file.bufferViews[image.bufferView];
      return new Blob([this.buffers[buffer].subarray(byteOffset, byteOffset + byteLength)], { type: image.mimeType });
    });
  }

  async material(from) {
    const material = newMaterial();
    const { pbrMetallicRoughness: main, normalTexture, occlusionTexture, emissiveTexture, emissiveFactor = [0, 0, 0] } = from;
    const put = async (map, info, more = {}) => {
      const pen = await this.picture(info);
      setMap(material, map, { picture: pen === null ? null : numbered(pen), ...more });
    };
    if (main !== undefined) {
      const { baseColorFactor = [1, 1, 1, 1], metallicFactor = 1, roughnessFactor = 1 } = main;
      await put(MAP.albedo, main.baseColorTexture, { color: packed(...baseColorFactor) });
      setMap(material, MAP.metal, { value: metallicFactor });
      setMap(material, MAP.rough, { value: roughnessFactor });
      const both = await this.picture(main.metallicRoughnessTexture);
      if (both !== null) {
        // one picture has both: how rough in its green, how much metal in its blue
        for (const [map, part] of [[MAP.rough, 1], [MAP.metal, 2]]) {
          const { width, height } = both.canvas;
          const image = both.getImageData(0, 0, width, height);
          for (let i = 0; i < image.data.length; i += 4) {
            image.data.fill(image.data[i + part], i, i + 3);
            image.data[i + 3] = 255;
          }
          const pen = canvasOf(width, height);
          pen.putImageData(image, 0, 0);
          setMap(material, map, { picture: numbered(pen) });
        }
      }
    }
    if (normalTexture !== undefined) await put(MAP.normal, normalTexture);
    if (occlusionTexture !== undefined) await put(MAP.shade, occlusionTexture);
    if (emissiveTexture !== undefined || emissiveFactor.some((part) => part > 0)) {
      await put(MAP.glow, emissiveTexture, { color: packed(...emissiveFactor) });
    }
    return material;
  }

  // The first skin's bones: the one above each, how it lies at rest, and what undoes it
  skeleton() {
    const skin = this.file.skins?.[0];
    if (skin === undefined) return;
    if (this.file.skins.length > 1) this.model.notes.push("it has more than one skeleton: the first is read");
    this.joints = skin.joints;
    // between a joint and the joint above it there may be nodes that are none
    this.offsets = this.joints.map((joint) => {
      let offset = ONE;
      let up = this.above[joint];
      for (; up !== -1 && !this.joints.includes(up); up = this.above[up]) offset = times(offset, this.local(up));
      return { offset, parent: up === -1 ? -1 : this.joints.indexOf(up) };
    });
    // a bone after the one above it
    this.sorted = [];
    const sort = (i) => {
      if (this.sorted.includes(i)) return;
      if (this.offsets[i].parent !== -1) sort(this.offsets[i].parent);
      this.sorted.push(i);
    };
    this.joints.forEach((_, i) => sort(i));
    const given = skin.inverseBindMatrices === undefined ? null : this.numbers(skin.inverseBindMatrices);
    const undo = this.joints.map((joint, i) =>
      (given === null ? undone(this.world(joint)) : [...given.subarray(i * 16, i * 16 + 16)]));
    // Every skinned mesh is put where its first bone at rest has it (its own node counts for nothing),
    // so that a bounding box is as large as the model is drawn; what undoes a bone takes that back first.
    this.base = times(undo[0], this.world(this.joints[0]));
    const back = undone(this.base);
    this.undo = undo.map((matrix) => times(back, matrix));
    this.model.bones = this.joints.map((joint, i) => ({ name: this.nodes[joint].name ?? "", parent: this.offsets[i].parent }));
    this.model.undo = this.undo.flat();
    this.model.rest = this.pose(this.joints.map((joint) => this.place(joint)));
  }

  // The bones, each given in the one above it, as they lie in the model
  pose(places) {
    const all = [];
    for (const i of this.sorted) {
      const { offset, parent } = this.offsets[i];
      const own = times(matrixOf(places[i]), offset);
      all[i] = parent === -1 ? own : times(own, all[parent]);
    }
    return all.flatMap(placeOf);
  }

  meshes() {
    this.nodes.forEach((node, index) => {
      if (node.mesh === undefined) return;
      for (const part of this.file.meshes[node.mesh].primitives) {
        if ((part.mode ?? 4) !== 4) {
          this.model.notes.push("one of its meshes is no triangles: it is left out");
          continue;
        }
        const { attributes } = part;
        if (attributes.POSITION === undefined) continue;
        const at = Float32Array.from(this.numbers(attributes.POSITION));
        const mesh = newMesh(at.length / 3, part.material === undefined ? 0 : part.material + 1);
        mesh.data[0] = at;
        const floats = (name) => (attributes[name] === undefined ? undefined : Float32Array.from(this.numbers(attributes[name])));
        mesh.data[1] = floats("TEXCOORD_0");
        mesh.data[2] = floats("NORMAL");
        mesh.data[4] = floats("TANGENT");
        mesh.data[5] = floats("TEXCOORD_1");
        if (attributes.COLOR_0 !== undefined) mesh.data[3] = this.colors(attributes.COLOR_0, mesh.count);
        if (part.indices !== undefined) mesh.order = Uint32Array.from(this.numbers(part.indices));
        this.model.meshes.push(mesh);
        this.bind(mesh, node, index, attributes);
      }
    });
  }

  colors(accessor, count) {
    const from = this.numbers(accessor);
    const parts = from.length / count;
    // (bytes that are not said to be shares are meant as them all the same)
    const by = this.file.accessors[accessor].componentType !== 5126 && !this.file.accessors[accessor].normalized
      ? LARGEST[this.file.accessors[accessor].componentType] : 1;
    const all = new Uint8Array(count * 4).fill(255);
    for (let i = 0; i < count; i++) for (let k = 0; k < parts; k++) all[i * 4 + k] = Math.min(1, Math.max(0, from[i * parts + k] / by)) * 255;
    return all;
  }

  // Where a mesh lies, and the bones that move it: its own, or the one its node hangs on
  bind(mesh, node, index, attributes) {
    let place = this.world(index);
    if (this.joints !== undefined && attributes.JOINTS_0 !== undefined && attributes.WEIGHTS_0 !== undefined && (node.skin ?? 0) === 0) {
      place = this.base;
      const bones = this.numbers(attributes.JOINTS_0);
      if (bones.some((bone) => bone >= MOST_BONES)) throw new Error(`it has more bones than ${MOST_BONES}`);
      mesh.data[7] = Uint8Array.from(bones);
      mesh.data[8] = Float32Array.from(this.numbers(attributes.WEIGHTS_0));
    } else if (this.joints !== undefined) {
      let up = this.above[index];
      while (up !== -1 && !this.joints.includes(up)) up = this.above[up];
      const bone = up === -1 ? -1 : this.joints.indexOf(up);
      if (bone !== -1 && bone < MOST_BONES) {
        // as the bone's own meshes are: what undoes the bone, undone, after the bone at rest
        place = times(times(place, undone(this.world(up))), undone(this.undo[bone]));
        mesh.data[7] = new Uint8Array(mesh.count * 4);
        mesh.data[8] = new Float32Array(mesh.count * 4);
        for (let i = 0; i < mesh.count; i++) [mesh.data[7][i * 4], mesh.data[8][i * 4]] = [bone, 1];
      }
    }
    move(mesh.data[0], place);
    if (mesh.data[2] !== undefined) turn(mesh.data[2], forNormals(place), 3);
    if (mesh.data[4] !== undefined) turn(mesh.data[4], place, 4);
  }

  clips() {
    if (this.joints === undefined) return;
    for (const { name = "", channels, samplers } of this.file.animations ?? []) {
      const moves = this.joints.map(() => ({}));
      let long = 0;
      for (const { sampler, target } of channels) {
        const bone = this.joints.indexOf(target.node);
        if (bone === -1 || !["translation", "rotation", "scale"].includes(target.path)) continue;
        const { input, output, interpolation = "LINEAR" } = samplers[sampler];
        const at = this.numbers(input);
        moves[bone][target.path] = { at, values: this.numbers(output), way: interpolation };
        long = Math.max(long, at[at.length - 1] ?? 0);
      }
      const frames = Math.floor(long * FRAMES + 1e-4) + 1;
      const poses = new Float32Array(frames * this.joints.length * 10);
      for (let frame = 0; frame < frames; frame++) {
        const places = this.joints.map((joint, i) => {
          const still = this.place(joint);
          const { translation, rotation, scale } = moves[i];
          return [...valueAt(translation, frame / FRAMES, still.slice(0, 3)), ...valueAt(rotation, frame / FRAMES, still.slice(3, 7)),
            ...valueAt(scale, frame / FRAMES, still.slice(7, 10))];
        });
        poses.set(this.pose(places), frame * this.joints.length * 10);
      }
      this.model.clips.push({ name, frames, poses });
    }
  }
}

// What a channel has at `time`; `still` when there is none
function valueAt(channel, time, still) {
  if (channel === undefined || channel.at.length === 0) return still;
  const { at, values, way } = channel;
  const parts = still.length;
  const smooth = way === "CUBICSPLINE";
  // (a smooth one has three to a key: how it comes in, the value, how it goes on)
  const take = (key, which = 1) => [...values.subarray((smooth ? key * 3 + which : key) * parts, ((smooth ? key * 3 + which : key) + 1) * parts)];
  let key = at.length - 1;
  while (key > 0 && at[key] > time) key--;
  if (time <= at[0] || key === at.length - 1 || way === "STEP") return take(key);
  const long = at[key + 1] - at[key];
  const share = long === 0 ? 0 : (time - at[key]) / long;
  if (smooth) {
    const [two, three] = [share ** 2, share ** 3];
    const [from, out, into, to] = [take(key), take(key, 2), take(key + 1, 0), take(key + 1)];
    const all = from.map((value, i) => (2 * three - 3 * two + 1) * value + (three - 2 * two + share) * out[i] * long
      + (3 * two - 2 * three) * to[i] + (three - two) * into[i] * long);
    return parts === 4 ? unit(all) : all;
  }
  if (parts === 4) return turnBetween(take(key), take(key + 1), share);
  const to = take(key + 1);
  return take(key).map((value, i) => value + (to[i] - value) * share);
}

async function gltfModel(path, bytes) {
  const file = new GLTF(path);
  await file.open(bytes);
  // the materials after raylib's own, which a mesh without one is drawn with
  file.model.materials = [newMaterial()];
  for (const material of file.file.materials ?? []) file.model.materials.push(await file.material(material));
  file.skeleton();
  file.meshes();
  file.clips();
  return file.model;
}

// ---- .obj, .mtl ----

const lines = (text) => text.replace(/\\\r?\n/g, " ").split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== "" && line[0] !== "#");

// The materials of a .mtl's text, by name
async function materialsOf(model, path, text) {
  const all = new Map();
  let now = null;
  for (const line of lines(text)) {
    const [word, ...rest] = line.split(/\s+/);
    if (word === "newmtl") all.set(rest.join(" "), now = { colors: {}, pictures: {}, shine: 0 });
    else if (now === null) continue;
    else if (/^K[dse]$/.test(word)) now.colors[word] = rest.slice(0, 3).map(Number);
    else if (word === "Ns") now.shine = Number(rest[0]);
    // (a picture's options, `-bm 0.5` and the like, stand before its name)
    else if (/^(map_|bump$|disp$)/i.test(word)) now.pictures[word.toLowerCase()] = rest.join(" ").replace(/^(-\w+(\s+(-?[\d.]+|on|off))*\s+)+/, "");
  }
  const made = new Map();
  for (const [name, { colors, pictures: named, shine }] of all) {
    const material = newMaterial();
    const load = async (file) => {
      if (file === undefined) return null;
      const pen = await pictureOf(model, file, async () => (await fileOf(beside(path, file.replaceAll("\\", "/")))).blob());
      return pen === null ? null : numbered(pen);
    };
    const { Kd = [1, 1, 1], Ks = [0, 0, 0], Ke = [0, 0, 0] } = colors;
    // a picture is drawn as it is, the colour is for where there is none
    setMap(material, MAP.albedo, { picture: await load(named.map_kd), color: named.map_kd === undefined ? packed(...Kd) : WHITE });
    setMap(material, MAP.metal, { picture: await load(named.map_ks), color: packed(...Ks) });
    setMap(material, MAP.normal, { picture: await load(named.map_bump ?? named.bump), color: WHITE, value: shine });
    setMap(material, MAP.glow, { color: packed(...Ke) });
    setMap(material, MAP.height, { picture: await load(named.disp) });
    made.set(name, material);
  }
  return made;
}

async function objModel(path, text) {
  const model = newModel();
  const from = { v: [], vt: [], vn: [] };
  const materials = new Map();
  // the faces of one object with one material are a mesh
  let faces = null;
  let named = "";
  const parts = [];
  for (const line of lines(text)) {
    const [word, ...rest] = line.split(/\s+/);
    if (word in from) from[word].push(rest.map(Number));
    else if (word === "o" || word === "g") faces = null;
    else if (word === "usemtl") { named = rest.join(" "); faces = null; }
    else if (word === "mtllib") {
      const name = rest.join(" ");
      try {
        const file = beside(path, name);
        for (const [key, material] of await materialsOf(model, file, await (await fileOf(file)).text())) materials.set(key, material);
      } catch (error) {
        model.notes.push(`the materials '${name}' did not load: ${error.message}`);
      }
    } else if (word === "f") {
      if (faces === null) parts.push(faces = { named, corners: [] });
      const corners = rest.map((one) => one.split("/").map((number, k) => {
        const all = [from.v, from.vt, from.vn][k];
        // from 1 up, or back from the last below 0
        return number === "" ? -1 : Number(number) > 0 ? Number(number) - 1 : all.length + Number(number);
      }));
      for (let i = 2; i < corners.length; i++) faces.corners.push(corners[0], corners[i - 1], corners[i]);
    }
  }
  if (parts.length === 0) throw new Error("it has no faces");
  const names = [...materials.keys()];
  model.materials = names.length === 0 ? [newMaterial()] : [...materials.values()];
  for (const { named: name, corners } of parts) {
    const mesh = newMesh(corners.length, Math.max(0, names.indexOf(name)));
    mesh.data[0] = new Float32Array(corners.length * 3);
    mesh.data[1] = new Float32Array(corners.length * 2);
    mesh.data[2] = new Float32Array(corners.length * 3);
    corners.forEach(([v, vt = -1, vn = -1], i) => {
      mesh.data[0].set((from.v[v] ?? [0, 0, 0]).slice(0, 3), i * 3);
      const [across, up = 0] = from.vt[vt] ?? [0, 1];
      mesh.data[1].set([across, 1 - up], i * 2);
      mesh.data[2].set((from.vn[vn] ?? [0, 1, 0]).slice(0, 3), i * 3);
    });
    model.meshes.push(mesh);
  }
  return model;
}

// ---- what the unit asks ----

const models = new Map();
let made = 0;
let fault = "";

async function kept(path, read) {
  fault = "";
  try {
    const bytes = new Uint8Array(await (await fileOf(path)).arrayBuffer());
    models.set(++made, await read(bytes));
    return made;
  } catch (error) {
    fault = error.message;
    return 0;
  }
}
export const ModelFault = () => fault;

export async function ModelLoad(path) {
  return kept(path, async (bytes) => {
    const start = new TextDecoder().decode(bytes.subarray(0, 4096));
    if (start.startsWith("glTF") || /^\s*\{/.test(start)) return gltfModel(path, bytes);
    if (/^\s*(#|mtllib|o|g|v|vn|vt|usemtl|s)\b/m.test(start)) return objModel(path, new TextDecoder().decode(bytes));
    throw new Error("it is no .gltf, .glb or .obj file");
  });
}
export async function MaterialsLoad(path) {
  return kept(path, async (bytes) => {
    const model = newModel();
    model.materials = [...(await materialsOf(model, path, new TextDecoder().decode(bytes))).values()];
    return model;
  });
}
export const ModelDrop = (number) => { models.delete(number); };

// what: 0 its meshes, 1 its materials, 2 its bones, 3 its clips, 4 its notes; 5 the vertices and 6 the
// material of mesh `at`; 7 the bone above bone `at`, -1 none; 8 the frames of clip `at`
export function ModelNumber(number, what, at) {
  const { meshes, materials, bones, clips, notes } = models.get(number);
  return [() => meshes.length, () => materials.length, () => bones.length, () => clips.length, () => notes.length,
    () => meshes[at].count, () => meshes[at].material, () => bones[at].parent, () => clips[at].frames][what]();
}
// what: 0 the name of bone `at`, 1 of clip `at`, 2 note `at`
export function ModelText(number, what, at) {
  const { bones, clips, notes } = models.get(number);
  return what === 0 ? bones[at].name : what === 1 ? clips[at].name : notes[at];
}
// Of mesh `at` the data `what`; with `at` -1: 0 what undoes each bone, 1 the bones at rest
export function ModelFloats(number, at, what) {
  const { meshes, undo, rest } = models.get(number);
  return at === -1 ? Float32Array.from(what === 0 ? undo : rest) : meshes[at].data[what] ?? new Float32Array(0);
}
export const ModelBytes = (number, at, what) => models.get(number).meshes[at].data[what] ?? new Uint8Array(0);
export const ModelOrder = (number, at) => models.get(number).meshes[at].order ?? new Uint32Array(0);
export const ModelPoses = (number, at) => models.get(number).clips[at].poses;
// Material `at`: of each of its maps the map, the picture, the colour, the value
export const ModelMaterial = (number, at) =>
  Float64Array.from([...models.get(number).materials[at].maps].flatMap(([map, values]) => [map, ...values]));

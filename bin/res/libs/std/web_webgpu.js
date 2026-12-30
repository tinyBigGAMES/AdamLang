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
  web_webgpu.js - the page's side of System.Web.WebGPU.Ext: memory on the
  graphics card, computing there, and drawing with shaders in WGSL.

  How it works. The card's work is written down in one list (work) and given to
  it when somebody needs what comes of it: a picture on the canvas, memory read
  back, memory about to change. What a program draws and computes comes in the
  list of its drawing (web_canvas.js), so all of it happens in its order. What
  is drawn on has a layer here, as web_webgl.js has one of its own: its colours
  with nothing behind them, its depth, and a canvas it is put together on.

  A shader's bindings are read off its text (readText): which of them an entry
  uses, itself or through what it calls, and as what. The card must be told
  exactly those.
*******************************************************************************/

import { fileOf, view } from "./web_window.js";
import { extra, pictures, penOf, settle, surfaceNow, sizeOf, putOn, rest as restAll } from "./web_canvas.js";

const SAMPLES = 4;
const COLORS = "rgba8unorm";
const DEPTHS = "depth24plus";
const SHAPES = ["triangle-list", "triangle-strip", "line-list", "line-strip", "point-list"];
const PAST = ["repeat", "clamp-to-edge", "mirror-repeat"];
const { MAP_READ, COPY_SRC, COPY_DST, INDEX, VERTEX, UNIFORM, STORAGE, INDIRECT } = globalThis.GPUBufferUsage ?? {};
// What a card starts a piece of a buffer at
const STEP = 256;

let card = null;
let about = "";
let asked = null;
let fault = "";
// What went wrong while nobody waited for it, each told once
const told = new Set();
let notes = [];
let frames = 0;

function note(text) {
  if (told.has(text)) return;
  told.add(text);
  notes.push(text);
}

async function ask() {
  if (!navigator.gpu) {
    fault = globalThis.isSecureContext ? "this browser has no WebGPU"
      : "a browser gives WebGPU only to a page it got by https or from this computer";
    return;
  }
  const adapter = await navigator.gpu.requestAdapter();
  if (adapter === null) {
    fault = "this browser has WebGPU, but no graphics card for it";
    return;
  }
  // (as large as the card takes it: a browser's usual limits are a phone's)
  const { maxBufferSize, maxStorageBufferBindingSize } = adapter.limits;
  const device = await adapter.requestDevice({ requiredLimits: { maxBufferSize, maxStorageBufferBindingSize } });
  about = [adapter.info?.vendor, adapter.info?.architecture].filter(Boolean).join(" ");
  device.lost.then(({ message }) => {
    if (card !== device) return;
    card = null;
    fault = `the graphics card was taken away: ${message}`;
    note(fault);
  });
  device.addEventListener("uncapturederror", ({ error }) => note(error.message));
  card = device;
}

export async function GpuOpen() {
  try {
    await (asked ??= ask());
  } catch (error) {
    fault = error.message;
  }
  return card !== null;
}
export const GpuFault = () => fault;
export const GpuAbout = () => about;
export function GpuNotes() {
  const all = notes.join("\n");
  notes = [];
  return all;
}

// ---- the card's work ----

let work = null;
let pass = null;
// Values given with a draw, not in a buffer of the program's: pieces of this, new with every piece of work
const arena = { buffer: null, at: 0 };
let turn = 0;

const writing = () => work ??= card.createCommandEncoder();

function endPass() {
  pass?.end();
  pass = null;
}

function submit() {
  endPass();
  if (work === null) return;
  card.queue.submit([work.finish()]);
  work = null;
  arena.at = 0;
  turn++;
}

function pieceOf(values) {
  const size = Math.ceil(values.byteLength / 16) * 16;
  if (arena.buffer === null || arena.at + size > arena.buffer.size) {
    arena.buffer = card.createBuffer({ size: Math.max(65536, size * 4, (arena.buffer?.size ?? 0) * 2),
      usage: UNIFORM | STORAGE | VERTEX | COPY_DST });
    arena.at = 0;
  }
  const piece = { buffer: arena.buffer, offset: arena.at, size };
  card.queue.writeBuffer(piece.buffer, piece.offset, values);
  arena.at = Math.ceil((arena.at + size) / STEP) * STEP;
  return piece;
}

// ---- buffers ----

const buffers = new Map();
let buffersMade = 0;

export function GpuBufferMake(size) {
  fault = "";
  if (card === null) return 0;
  if (size > card.limits.maxBufferSize) {
    fault = `${size} bytes are more than this card gives in one piece: ${card.limits.maxBufferSize}`;
    return 0;
  }
  buffers.set(++buffersMade, card.createBuffer({ size: Math.max(16, Math.ceil(size / 4) * 4),
    usage: STORAGE | UNIFORM | VERTEX | INDEX | INDIRECT | COPY_SRC | COPY_DST }));
  return buffersMade;
}

export function GpuBufferWrite(number, offset, bytes) {
  const buffer = buffers.get(number);
  if (card === null || buffer === undefined) return;
  let given = bytes;
  // (the card takes them four at a time)
  if (given.length % 4 !== 0) {
    given = new Uint8Array(Math.ceil(bytes.length / 4) * 4);
    given.set(bytes);
  }
  card.queue.writeBuffer(buffer, offset, given);
}

export async function GpuBufferRead(number, offset, size) {
  const buffer = buffers.get(number);
  if (card === null || buffer === undefined || size === 0) return new Uint8Array(0);
  const whole = Math.ceil(size / 4) * 4;
  const back = card.createBuffer({ size: whole, usage: MAP_READ | COPY_DST });
  endPass();
  writing().copyBufferToBuffer(buffer, offset, back, 0, whole);
  submit();
  try {
    await back.mapAsync(GPUMapMode.READ);
    return new Uint8Array(back.getMappedRange()).slice(0, size);
  } catch (error) {
    note(`a buffer could not be read back: ${error.message}`);
    return new Uint8Array(0);
  } finally {
    back.destroy();
  }
}

export function GpuBufferDrop(number) {
  buffers.get(number)?.destroy();
  buffers.delete(number);
}

export async function GpuWait() {
  if (card === null) return;
  submit();
  await card.queue.onSubmittedWorkDone();
}

// ---- a shader's text ----

// The text without its comments, each line where it was
const bare = (text) => {
  let out = "";
  let deep = 0;
  for (let i = 0; i < text.length; i++) {
    const two = text.substr(i, 2);
    if (two === "/*") { deep++; i++; out += " "; continue; }
    if (deep > 0 && two === "*/") { deep--; i++; continue; }
    if (deep === 0 && two === "//") while (i < text.length && text[i] !== "\n") i++;
    if (deep === 0 || text[i] === "\n") out += text[i] ?? "";
  }
  return out;
};

// How a binding is given to the card, by the words it is declared with
function layoutOf(space, type) {
  if (space[0] === "uniform") return { buffer: { type: "uniform" } };
  if (space[0] === "storage") return { buffer: { type: space.includes("read_write") ? "storage" : "read-only-storage" } };
  if (type[0] === "sampler") return { sampler: { type: "filtering" } };
  if (type[0] === "texture_2d" && type[2] === "f32") return { texture: { sampleType: "float" } };
  return null;
}

// Its entries ({ name, stage, uses }), and the bindings they use ({ at, name, layout })
function readText(text) {
  const words = bare(text).match(/[A-Za-z_]\w*|\d[\w.]*|\S/g) ?? [];
  const vars = new Map();
  const routines = new Map();
  let i = 0;
  // the words from here to `end`, brackets and all, `end` passed
  const upTo = (...ends) => {
    const out = [];
    let deep = 0;
    while (i < words.length) {
      const word = words[i++];
      if (deep === 0 && ends.includes(word)) break;
      if ("([{".includes(word)) deep++;
      if (")]}".includes(word)) deep--;
      out.push(word);
    }
    return out;
  };
  let marks = new Map();
  while (i < words.length) {
    const word = words[i++];
    if (word === "@") {
      const name = words[i++];
      let inside = [];
      if (words[i] === "(") { i++; inside = upTo(")"); }
      marks.set(name, inside);
    } else if (word === "var") {
      let space = [];
      if (words[i] === "<") { i++; space = upTo(">"); }
      const name = words[i++];
      const type = upTo(";").slice(1);
      if (marks.has("binding")) {
        const [at, group] = [Number(marks.get("binding").join("")), Number((marks.get("group") ?? ["0"]).join(""))];
        if (group !== 0) throw new Error(`'${name}' is in group ${group}: only group 0 is given here`);
        if (!Number.isInteger(at)) throw new Error(`'${name}' has a binding that is no plain number`);
        const layout = layoutOf(space, type);
        if (layout === null) {
          throw new Error(`'${name}' is a ${type.join("")}: buffers, texture_2d<f32> and sampler are given here`);
        }
        vars.set(name, { at, name, layout });
      }
      marks = new Map();
    } else if (word === "fn") {
      const name = words[i++];
      const head = upTo("{");
      const inside = upTo("}");
      const stage = ["vertex", "fragment", "compute"].find((one) => marks.has(one)) ?? "";
      routines.set(name, { name, stage, words: new Set([...head, ...inside]) });
      marks = new Map();
    } else if (word === "struct") {
      upTo("{");
      upTo("}");
      marks = new Map();
    } else if (word !== ";") {
      upTo(";");
      marks = new Map();
    }
  }
  const entries = [];
  for (const { name, stage } of routines.values()) {
    if (stage === "") continue;
    const uses = new Map();
    const seen = new Set();
    const ahead = [name];
    while (ahead.length > 0) {
      const next = ahead.pop();
      if (seen.has(next)) continue;
      seen.add(next);
      for (const word of routines.get(next).words) {
        if (routines.has(word)) ahead.push(word);
        if (vars.has(word)) uses.set(vars.get(word).at, vars.get(word));
      }
    }
    entries.push({ name, stage, uses });
  }
  return entries;
}

// ---- shaders ----

// name; module; entries; given: a binding's buffer, picture, sampler or values; ways: its pipelines
const shaders = new Map();
let shadersMade = 0;
// The vertices of Paint: four corners, each its place and where in the picture it is
const CORNERS = `
struct Corner { @builtin(position) place: vec4f, @location(0) uv: vec2f }
@vertex fn corner(@location(0) place: vec2f, @location(1) uv: vec2f) -> Corner { return Corner(vec4f(place, 0, 1), uv); }`;
let corners = null;

// What `entries` use together, as the card is told it
function groupOf(entries) {
  const uses = new Map();
  for (const { stage, uses: own } of entries) {
    for (const one of own.values()) {
      const kept = uses.get(one.at) ?? { ...one, visibility: 0 };
      if (kept.name !== one.name) throw new Error(`'${kept.name}' and '${one.name}' both have binding ${one.at}`);
      kept.visibility |= GPUShaderStage[stage.toUpperCase()];
      uses.set(one.at, kept);
    }
  }
  const layout = card.createBindGroupLayout({ entries: [...uses.values()].map(({ at, visibility, layout: own }) =>
    ({ binding: at, visibility, ...own })) });
  return { uses, layout, whole: card.createPipelineLayout({ bindGroupLayouts: [layout] }) };
}

function computing(shader, entry) {
  const group = groupOf([entry]);
  return { group, setup: { layout: group.whole, compute: { module: shader.module, entryPoint: entry.name } } };
}

// vertex: null for Paint's corners
function drawing(shader, vertex, fragment, shape, solid, adds) {
  const group = groupOf(vertex === null ? [fragment] : [vertex, fragment]);
  const over = "one-minus-src-alpha";
  return { group, setup: {
    layout: group.whole,
    vertex: vertex !== null ? { module: shader.module, entryPoint: vertex.name }
      : { module: corners ??= card.createShaderModule({ code: CORNERS }), entryPoint: "corner", buffers: [{ arrayStride: 16,
        attributes: [{ shaderLocation: 0, offset: 0, format: "float32x2" }, { shaderLocation: 1, offset: 8, format: "float32x2" }] }] },
    fragment: { module: shader.module, entryPoint: fragment.name, targets: [{ format: COLORS, blend: {
      color: { srcFactor: "src-alpha", dstFactor: adds ? "one" : over },
      alpha: { srcFactor: adds ? "zero" : "one", dstFactor: adds ? "one" : over } } }] },
    primitive: { topology: SHAPES[shape] ?? SHAPES[0] },
    depthStencil: { format: DEPTHS, depthWriteEnabled: solid, depthCompare: solid ? "less-equal" : "always" },
    multisample: { count: SAMPLES },
  } };
}

// The pipeline kept under `key`, made by `make` when there is none yet; null for one that cannot be
function way(shader, key, make, kind) {
  let kept = shader.ways.get(key);
  if (kept !== undefined) return kept;
  kept = null;
  try {
    const { group, setup } = make();
    card.pushErrorScope("validation");
    kept = { group, pipeline: kind === "compute" ? card.createComputePipeline(setup) : card.createRenderPipeline(setup) };
    card.popErrorScope().then((error) => {
      if (error === null) return;
      note(`the shader '${shader.name}' cannot be used so: ${error.message}`);
      shader.ways.set(key, null);
    });
  } catch (error) {
    note(`the shader '${shader.name}' cannot be used so: ${error.message}`);
  }
  shader.ways.set(key, kept);
  return kept;
}

const first = (shader, stage) => shader.entries.findIndex((entry) => entry.stage === stage);

async function newShader(name, text) {
  card.pushErrorScope("validation");
  const module = card.createShaderModule({ code: text });
  const { messages } = await module.getCompilationInfo();
  await card.popErrorScope();
  const wrong = messages.filter(({ type }) => type === "error");
  if (wrong.length > 0) {
    throw new Error(wrong.slice(0, 5).map(({ lineNum, message }) => `line ${lineNum}: ${message}`).join("; "));
  }
  const shader = { name, module, entries: readText(text), given: new Map(), ways: new Map() };
  if (shader.entries.length === 0) throw new Error("it has no @compute, @vertex or @fragment routine");
  // what is usual is made now, so that its mistakes are told now
  for (const [at, entry] of shader.entries.entries()) {
    if (entry.stage !== "compute") continue;
    const { group, setup } = computing(shader, entry);
    shader.ways.set(`run ${at}`, { group, pipeline: await card.createComputePipelineAsync(setup) });
  }
  const [vertex, fragment] = [first(shader, "vertex"), first(shader, "fragment")];
  if (fragment >= 0) {
    const { group, setup } = drawing(shader, shader.entries[vertex] ?? null, shader.entries[fragment], vertex < 0 ? 1 : 0,
      false, false);
    const pipeline = await card.createRenderPipelineAsync(setup);
    shader.ways.set(vertex < 0 ? `paint ${fragment} false` : `draw ${vertex} ${fragment} 0 false false`, { group, pipeline });
  }
  return shader;
}

export async function GpuShaderMake(name, text) {
  fault = "";
  if (card === null) return 0;
  try {
    const shader = await newShader(name, text);
    shaders.set(++shadersMade, shader);
    return shadersMade;
  } catch (error) {
    fault = error.message;
    return 0;
  }
}
export async function GpuShaderLoad(path) {
  let text;
  try {
    text = await (await fileOf(path)).text();
  } catch (error) {
    fault = error.message;
    return 0;
  }
  return GpuShaderMake(path, text);
}
// An entry's number, -1 for none; "" is the first of its kind
export const GpuShaderEntry = (number, stage, name) => {
  const shader = shaders.get(number);
  if (shader === undefined) return -1;
  return shader.entries.findIndex((entry) => entry.stage === stage && (name === "" || entry.name === name));
};
export function GpuShaderDrop(number) {
  shaders.delete(number);
}

// ---- pictures ----

const samplers = new Map();
function samplerOf(smooth, wrap) {
  const key = smooth * 3 + wrap;
  if (!samplers.has(key)) {
    const [filter, past] = [smooth > 0 ? "linear" : "nearest", PAST[wrap] ?? PAST[0]];
    samplers.set(key, card.createSampler({ magFilter: filter, minFilter: filter, addressModeU: past, addressModeV: past }));
  }
  return samplers.get(key);
}

function pictureOf(number) {
  const picture = pictures.get(number);
  if (picture === undefined) return null;
  const { width, height } = picture;
  const now = picture.live ? frames : picture.version;
  if (picture.card === null) {
    const made = card.createTexture({ size: [width, height], format: "rgba8unorm",
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
    picture.card = { made, seen: made.createView(), version: -1 };
  }
  const kept = picture.card;
  if (kept.version !== now) {
    // what is written down already is drawn with the picture as it was
    submit();
    if (picture.source instanceof ImageBitmap) penOf(picture);
    // (a video may have no frame to show yet)
    if (!(picture.source.readyState < 2)) {
      card.queue.copyExternalImageToTexture({ source: picture.source }, { texture: kept.made }, [width, height]);
    }
    kept.version = now;
  }
  return kept.seen;
}

// What a pipeline's bindings are now; null when one was given nothing that fits
function bound(shader, { uses, layout }) {
  const entries = [];
  // (pictures first: a new one ends the work so far, and with it the pieces of the arena)
  for (const { at, layout: own } of uses.values()) {
    const given = shader.given.get(at);
    if (own.texture && given?.picture !== undefined) given.seen = pictureOf(given.picture);
  }
  for (const { at, name, layout: own } of uses.values()) {
    const given = shader.given.get(at);
    let resource = null;
    if (own.sampler) {
      resource = samplerOf(given?.smooth ?? 1, given?.wrap ?? 1);
    } else if (own.texture) {
      resource = given?.seen ?? null;
    } else if (given?.buffer !== undefined) {
      const buffer = buffers.get(given.buffer);
      if (buffer !== undefined) resource = { buffer };
    } else if (given?.values !== undefined) {
      if (given.turn !== turn) Object.assign(given, { piece: pieceOf(given.values), turn });
      resource = given.piece;
    }
    if (resource === null) {
      note(`the shader '${shader.name}' has nothing for '${name}', binding ${at}: nothing is done with it until it has`);
      return null;
    }
    entries.push({ binding: at, resource });
  }
  return card.createBindGroup({ layout, entries });
}

// ---- layers ----

let open = null;
let frameLayer = null;

function openLayer(surface, blend) {
  // what someone else has drawn comes first
  restAll();
  const { picture } = surface;
  const make = () => ({ width: 0, height: 0, fresh: true, begun: false, surface: null, blend: 0,
    canvas: null, pen: null, color: null, depth: null });
  const layer = picture === null ? frameLayer ??= make() : picture.cardLayer ??= make();
  const [width, height] = sizeOf(surface).map((size) => Math.max(1, Math.ceil(size - 0.001)));
  if (layer.width !== width || layer.height !== height) {
    layer.color?.destroy();
    layer.depth?.destroy();
    const made = (format) => card.createTexture({ size: [width, height], format, sampleCount: SAMPLES,
      usage: GPUTextureUsage.RENDER_ATTACHMENT });
    const canvas = new OffscreenCanvas(width, height);
    const pen = canvas.getContext("webgpu");
    pen.configure({ device: card, format: COLORS, alphaMode: "premultiplied" });
    Object.assign(layer, { width, height, canvas, pen, color: made(COLORS), depth: made(DEPTHS), fresh: true });
  }
  Object.assign(layer, { surface, blend, begun: false });
  open = layer;
}

// The layer for `surface`. Alpha and Additive are done in it; for another blend what is drawn in a row
// is put on the canvas the canvas's own way.
function ready(surface) {
  if (surface.stale) settle(surface);
  const blend = surface.blend > 1 ? surface.blend : 0;
  if (open !== null && (open.surface !== surface || open.blend !== blend)) rest();
  if (open === null) openLayer(surface, blend);
  return open;
}

function drawingOn(layer) {
  if (pass !== null) return pass;
  pass = writing().beginRenderPass({
    colorAttachments: [{ view: layer.color.createView(), loadOp: layer.begun ? "load" : "clear",
      clearValue: [0, 0, 0, 0], storeOp: "store" }],
    depthStencilAttachment: { view: layer.depth.createView(), depthLoadOp: layer.fresh ? "clear" : "load",
      depthClearValue: 1, depthStoreOp: "store" },
  });
  Object.assign(layer, { begun: true, fresh: false });
  return pass;
}

function rest() {
  if (card === null) { open = work = pass = null; return; }
  if (open === null) { submit(); return; }
  const layer = open;
  open = null;
  endPass();
  if (!layer.begun) { submit(); return; }
  writing().beginRenderPass({ colorAttachments: [{ view: layer.color.createView(),
    resolveTarget: layer.pen.getCurrentTexture().createView(), loadOp: "load", storeOp: "discard" }] }).end();
  submit();
  putOn(layer.surface, layer.canvas, 0, layer.width, layer.height, layer.blend);
}
extra.rests.push(rest);

extra.clears.push(({ picture }) => {
  const layer = picture === null ? frameLayer : picture.cardLayer;
  if (layer !== null) layer.fresh = true;
});

extra.drops.push(({ card: kept, cardLayer: layer }) => {
  kept?.made.destroy();
  if (layer === null) return;
  if (open === layer) open = null;
  layer.color.destroy();
  layer.depth.destroy();
});

view.onEnd.push(() => {
  frames++;
  if (frameLayer !== null) frameLayer.fresh = true;
});

// ---- drawing and computing ----

function give(d, i, given) {
  const shader = shaders.get(d[i]);
  if (shader !== undefined) shader.given.set(d[i + 1], given);
}

const KINDS = [Float32Array, Int32Array, Uint32Array];

Object.assign(extra.draws, {
  // each: a shader, a binding, what it is given: a buffer; a picture; how smooth and what lies past the
  // edges; what kind its values are and they
  80: (d, i) => give(d, i, { buffer: d[i + 2] }),
  81: (d, i) => give(d, i, { picture: d[i + 2] }),
  82: (d, i) => give(d, i, { smooth: d[i + 2], wrap: d[i + 3] }),
  83: (d, i, own) => give(d, i, { values: KINDS[d[i + 2]].from(d.subarray(i + 3, i + own)) }),
  // a shader, its entry, how many groups across, down, deep
  84: (d, i) => {
    const [number, at, x, y, z] = d.subarray(i, i + 5);
    const shader = shaders.get(number);
    if (card === null || shader === undefined) return;
    const { group, pipeline } = way(shader, `run ${at}`, () => computing(shader, shader.entries[at]), "compute") ?? {};
    if (pipeline === undefined) return;
    const bindings = bound(shader, group);
    if (bindings === null) return;
    endPass();
    const run = writing().beginComputePass();
    run.setPipeline(pipeline);
    run.setBindGroup(0, bindings);
    run.dispatchWorkgroups(x, y, z);
    run.end();
  },
  // a shader, its vertex entry, its fragment entry, how many vertices, how often, 1 with depth, SHAPES
  85: (d, i) => {
    const surface = surfaceNow();
    const [number, vertex, fragment, count, times, depth, shape] = d.subarray(i, i + 7);
    const shader = shaders.get(number);
    if (card === null || shader === undefined || surface === null) return;
    const layer = ready(surface);
    const [solid, adds] = [depth === 1, surface.blend === 1];
    const { group, pipeline } = way(shader, `draw ${vertex} ${fragment} ${shape} ${solid} ${adds}`,
      () => drawing(shader, shader.entries[vertex], shader.entries[fragment], shape, solid, adds), "render") ?? {};
    if (pipeline === undefined) return;
    const bindings = bound(shader, group);
    if (bindings === null) return;
    const on = drawingOn(layer);
    on.setPipeline(pipeline);
    on.setBindGroup(0, bindings);
    on.draw(count, times);
  },
  // a shader, its fragment entry, a rectangle's left, top, width, height
  86: (d, i) => {
    const surface = surfaceNow();
    const [number, fragment, x, y, wide, high] = d.subarray(i, i + 6);
    const shader = shaders.get(number);
    if (card === null || shader === undefined || surface === null) return;
    const layer = ready(surface);
    const adds = surface.blend === 1;
    const { group, pipeline } = way(shader, `paint ${fragment} ${adds}`,
      () => drawing(shader, null, shader.entries[fragment], 1, false, adds), "render") ?? {};
    if (pipeline === undefined) return;
    const bindings = bound(shader, group);
    if (bindings === null) return;
    const move = surface.pen.getTransform();
    const [across, down] = surface.picture === null ? [view.left, view.top] : [0, 0];
    const corner = (right, under) => {
      const [px, py] = [x + right * wide, y + under * high];
      return [(move.a * px + move.c * py + move.e - across) / layer.width * 2 - 1,
        1 - (move.b * px + move.d * py + move.f - down) / layer.height * 2, right, under];
    };
    const { buffer, offset, size } = pieceOf(new Float32Array([corner(0, 0), corner(0, 1), corner(1, 0), corner(1, 1)].flat()));
    const on = drawingOn(layer);
    on.setPipeline(pipeline);
    on.setBindGroup(0, bindings);
    on.setVertexBuffer(0, buffer, offset, size);
    on.draw(4);
  },
});

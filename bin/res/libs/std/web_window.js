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
  web_window.js - the page's side of System.Web.Window.Ext: the canvas a
  program draws in, its frames, and the keys. The other .Ext units' scripts
  import `view` from here: the canvas, its pen and where the frame lies.
*******************************************************************************/

// The one window: its canvas and pen, the frame's own size, and where the
// frame lies in the canvas (in the canvas's pixels)
export const view = {
  id: 0, canvas: null, pen: null, own: false,
  width: 0, height: 0, integer: false, scale: 1, left: 0, top: 0,
  drawing: false,
  // What the other scripts do as the window opens, as a frame's drawing ends, once the frame was
  // shown, as the window closes
  onOpen: [], onShow: [], onEnd: [], onPoll: [], onClose: [],
};

const clock = { start: 0, last: 0, due: 0, delta: 0, step: 0, times: [] };
const keys = { down: new Set(), pressed: new Set(), again: new Set(), released: new Set(), order: [], text: [] };
let coming = { pressed: new Set(), again: new Set(), released: new Set(), order: [], text: [] };
let exitKey = 256;
let ending = false;
let opened = 0;

// KeyboardEvent.code as the numbers of the unit's Key
const CODES = {
  Space: 32, Quote: 39, Comma: 44, Minus: 45, Period: 46, Slash: 47, Semicolon: 59, Equal: 61,
  BracketLeft: 91, Backslash: 92, BracketRight: 93, Backquote: 96,
  Escape: 256, Enter: 257, Tab: 258, Backspace: 259, Insert: 260, Delete: 261,
  ArrowRight: 262, ArrowLeft: 263, ArrowDown: 264, ArrowUp: 265,
  PageUp: 266, PageDown: 267, Home: 268, End: 269,
  CapsLock: 280, ScrollLock: 281, NumLock: 282, PrintScreen: 283, Pause: 284,
  NumpadDecimal: 330, NumpadDivide: 331, NumpadMultiply: 332, NumpadSubtract: 333,
  NumpadAdd: 334, NumpadEnter: 335, NumpadEqual: 336,
  ShiftLeft: 340, ControlLeft: 341, AltLeft: 342, MetaLeft: 343,
  ShiftRight: 344, ControlRight: 345, AltRight: 346, MetaRight: 347, ContextMenu: 348,
};
for (let i = 0; i < 26; i++) CODES["Key" + String.fromCharCode(65 + i)] = 65 + i;
for (let i = 0; i < 10; i++) { CODES["Digit" + i] = 48 + i; CODES["Numpad" + i] = 320 + i; }
for (let i = 1; i <= 12; i++) CODES["F" + i] = 289 + i;

// Keys the browser keeps: reload and its own tools
const BROWSERS = new Set(["F5", "F12"]);

// A text field of the page's own takes its keys itself
const inField = (event) => {
  const at = event.target;
  return at && at.closest && at.closest("input, textarea, select, [contenteditable]") !== null;
};

function onKeyDown(event) {
  if (inField(event)) return;
  const key = CODES[event.code];
  if (key !== undefined) {
    if (event.repeat) coming.again.add(key);
    else { keys.down.add(key); coming.pressed.add(key); coming.order.push(key); }
  }
  const typed = !event.ctrlKey && !event.metaKey && [...event.key].length === 1;
  if (typed) coming.text.push(event.key.codePointAt(0));
  // The page does not scroll or move its focus under a game; Ctrl+R and the like stay
  if (key !== undefined && !BROWSERS.has(event.code) && !event.ctrlKey && !event.metaKey) event.preventDefault();
}

function onKeyUp(event) {
  const key = CODES[event.code];
  if (key !== undefined && keys.down.delete(key)) coming.released.add(key);
}

// Keys held as the page loses the keyboard send no keyup
function onBlur() {
  for (const key of keys.down) coming.released.add(key);
  keys.down.clear();
}

function place() {
  const canvas = view.canvas;
  const dots = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.round(canvas.clientWidth * dots));
  const height = Math.max(1, Math.round(canvas.clientHeight * dots));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  let scale = Math.min(width / view.width, height / view.height);
  if (view.integer && scale >= 1) scale = Math.floor(scale);
  view.scale = scale;
  view.left = Math.floor((width - view.width * scale) / 2);
  view.top = Math.floor((height - view.height * scale) / 2);
}

// The browser's answer for a file beside the page, or for one of the program's own files
// ("adam:0:/saves/one.png", System.Wasm64's HostAddress); an error says in plain words why there
// is none
export async function fileOf(path) {
  const own = /^adam:(\d+):(.*)$/s.exec(path);
  if (own !== null) {
    try {
      return new Response(await globalThis[Symbol.for("adam.files")][Number(own[1])].whole(own[2]));
    } catch (error) {
      if (error.code === undefined) throw error;
      throw new Error(error.code === 2 ? "there is no such file" : error.code === 21 ? "it is a folder" : "it cannot be read");
    }
  }
  const answer = await fetch(path);
  if (!answer.ok) throw new Error(answer.status === 404 ? "there is no such file" : `the server answered ${answer.status}`);
  return answer;
}

export const css = (color) =>
  "rgb(" + (color >>> 24) + " " + ((color >>> 16) & 255) + " " + ((color >>> 8) & 255) + " / " + (color & 255) / 255 + ")";

export function WindowOpen(width, height, title, element, integer) {
  if (view.id !== 0) WindowClose(view.id);
  let canvas;
  if (element !== "") {
    canvas = document.getElementById(element);
    if (!(canvas instanceof HTMLCanvasElement)) throw new Error("the page has no <canvas id=\"" + element + "\">");
  } else {
    canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;outline:none";
    document.body.appendChild(canvas);
  }
  view.canvas = canvas;
  view.own = element === "";
  view.pen = canvas.getContext("2d");
  view.width = width;
  view.height = height;
  view.integer = integer;
  if (title !== "") document.title = title;
  addEventListener("keydown", onKeyDown);
  addEventListener("keyup", onKeyUp);
  addEventListener("blur", onBlur);
  clock.start = clock.last = performance.now();
  clock.due = clock.delta = 0;
  clock.times = [];
  ending = false;
  view.id = ++opened;
  place();
  for (const act of view.onOpen) act();
  return view.id;
}

// The frame's drawing is over: the pen as it was before it
function finish() {
  if (view.pen === null || !view.drawing) return;
  for (const act of view.onEnd) act();
  view.pen.restore();
  view.drawing = false;
}

export function WindowClose(id) {
  if (id !== view.id || id === 0) return;
  finish();
  for (const act of view.onClose) act();
  removeEventListener("keydown", onKeyDown);
  removeEventListener("keyup", onKeyUp);
  removeEventListener("blur", onBlur);
  onBlur();
  poll();
  if (document.fullscreenElement === view.canvas) document.exitFullscreen();
  if (view.own) view.canvas.remove();
  view.id = 0;
  view.canvas = view.pen = null;
}

export const WindowReady = (id) => id !== 0 && id === view.id;
export const WindowRunning = (id) => id !== 0 && id === view.id && !ending;
export const WindowEnd = () => { ending = true; };
export const WindowSetExitKey = (key) => { exitKey = key; };
export const WindowTitle = (text) => { document.title = text; };
export const WindowSetSize = (width, height, integer) => { view.width = width; view.height = height; view.integer = integer; if (view.canvas) place(); };
export const WindowFullscreen = () => view.canvas !== null && document.fullscreenElement === view.canvas;
export const WindowFocused = () => document.hasFocus();
export const WindowHidden = () => document.hidden;

// A browser grants this only soon after a key or a click; what it refuses is no error
export function WindowSetFullscreen(on) {
  if (view.canvas === null) return;
  if (on) view.canvas.requestFullscreen().catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}

// 0 .. 3: the frame's left, top, width and height in the canvas; 4: its scale;
// 5, 6: the canvas's own size
export function WindowPlace(what) {
  if (view.canvas === null) return 0;
  return [view.left, view.top, view.width * view.scale, view.height * view.scale, view.scale,
    view.canvas.width, view.canvas.height][what];
}

export function WindowBegin(color, bars) {
  if (view.pen === null || view.drawing) return;
  place();
  const pen = view.pen;
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.fillStyle = css(bars);
  pen.clearRect(0, 0, view.canvas.width, view.canvas.height);
  pen.fillRect(0, 0, view.canvas.width, view.canvas.height);
  pen.save();
  pen.translate(view.left, view.top);
  pen.scale(view.scale, view.scale);
  pen.beginPath();
  pen.rect(0, 0, view.width, view.height);
  pen.clip();
  pen.fillStyle = css(color);
  pen.fillRect(0, 0, view.width, view.height);
  view.drawing = true;
}

// What the canvas shows, as a .png file's bytes; none when there is no window
export async function WindowShot() {
  if (view.canvas === null) return new Uint8Array(0);
  for (const act of view.onShow) act();
  const shot = await new Promise((go) => view.canvas.toBlob(go));
  return shot === null ? new Uint8Array(0) : new Uint8Array(await shot.arrayBuffer());
}

// What came since the last frame is this frame's
function poll() {
  keys.pressed = coming.pressed;
  keys.again = coming.again;
  keys.released = coming.released;
  keys.order = coming.order;
  keys.text = coming.text;
  coming = { pressed: new Set(), again: new Set(), released: new Set(), order: [], text: [] };
  if (exitKey !== 0 && keys.pressed.has(exitKey)) ending = true;
}

const screen = () => new Promise((go) => requestAnimationFrame(go));

export async function WindowEndFrame() {
  finish();
  let now = await screen();
  if (clock.step > 0) {
    // The screen's own beat is the only wait: the first one that is not too early (2 ms: a beat's jitter)
    while (now < clock.due - 2) now = await screen();
    clock.due = now - clock.due > clock.step ? now + clock.step : clock.due + clock.step;
  }
  clock.delta = Math.max(0, now - clock.last) / 1000;
  clock.last = now;
  clock.times.push(now);
  while (clock.times.length > 1 && now - clock.times[0] > 1000) clock.times.shift();
  poll();
  for (const act of view.onPoll) act(clock.delta);
}

export const ClockTarget = (fps) => { clock.step = fps > 0 ? 1000 / fps : 0; clock.due = 0; };
export const ClockDelta = () => clock.delta;
export const ClockNow = () => (clock.start === 0 ? 0 : (performance.now() - clock.start) / 1000);
export const ClockFPS = () => {
  const times = clock.times;
  return times.length < 2 ? 0 : Math.round((times.length - 1) * 1000 / (times[times.length - 1] - times[0]));
};
export const ClockWait = async (seconds) => new Promise((go) => setTimeout(go, seconds * 1000));

// what: 0 down, 1 pressed, 2 pressed or repeated, 3 released
export const KeyIs = (key, what) =>
  what === 0 ? keys.down.has(key) : what === 1 ? keys.pressed.has(key)
    : what === 2 ? keys.pressed.has(key) || keys.again.has(key) : keys.released.has(key);
export const KeyNext = () => keys.order.shift() ?? 0;
export const KeyNextChar = () => keys.text.shift() ?? 0;

export async function ClipboardText() {
  try { return await navigator.clipboard.readText(); } catch { return ""; }
}
export async function ClipboardSet(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

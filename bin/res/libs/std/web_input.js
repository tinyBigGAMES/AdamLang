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
  web_input.js - the page's side of System.Web.Input.Ext: the mouse, touches
  and what they mean together (gestures), gamepads. The keys are
  web_window.js's, which needs them itself.
*******************************************************************************/

import { view } from "./web_window.js";

const mouse = {
  x: 0, y: 0, lastX: 0, lastY: 0, dx: 0, dy: 0, wheelX: 0, wheelY: 0,
  down: new Set(), pressed: new Set(), released: new Set(), inside: false, locked: false,
};
const fresh = () => ({ pressed: new Set(), released: new Set(), wheelX: 0, wheelY: 0, turnX: 0, turnY: 0 });
let coming = fresh();
let touches = [];
const now = new Map();
let pads = [];
let wantsLock = false;

// MouseEvent.button as the numbers of the unit's Button
const BUTTONS = [0, 2, 1, 3, 4];

const CURSORS = ["default", "default", "text", "crosshair", "pointer", "ew-resize", "ns-resize", "nwse-resize",
  "nesw-resize", "move", "not-allowed"];
let cursor = 0;
let hidden = false;

// The frame's units a CSS pixel covers
const unit = () => (window.devicePixelRatio || 1) / view.scale;

// Where an event is, in the frame's own units
function at(event) {
  const box = view.canvas.getBoundingClientRect();
  const dots = window.devicePixelRatio || 1;
  return [((event.clientX - box.left) * dots - view.left) / view.scale,
    ((event.clientY - box.top) * dots - view.top) / view.scale];
}

function press(button) { mouse.down.add(button); coming.pressed.add(button); }
function lift(button) { if (mouse.down.delete(button)) coming.released.add(button); }

// ---- gestures: what one or two fingers do, or the mouse with its left button held ----

// The numbers of the unit's TouchGesture
const TAP = 0, DOUBLE_TAP = 1, HOLD = 2, DRAG = 3, SWIPE_RIGHT = 4, SWIPE_LEFT = 5, SWIPE_UP = 6, SWIPE_DOWN = 7,
  PINCH_IN = 8, PINCH_OUT = 9;
// Distances are shares of the frame, times milliseconds. A second tap: how soon and how near; what a
// finger moves at least before it means it; how long it is down before it drags and no longer
// swipes; how much of the frame a second a swipe covers; what two fingers come apart at least
const AGAIN_WITHIN = 300, AGAIN_NEAR = 0.03, MOVES = 0.015, DRAGS_AFTER = 300, SWIPE_SPEED = 0.2, PINCHES = 0.005;
const MOUSE = "mouse";

// What touches the frame and where, in shares of it
const points = new Map();
// start, since: where and when the first came down; tap, tapAt: the last tap, null once it is used;
// spent: more than one touched, so what is left of them means nothing until all are gone
const hand = { start: [0, 0], since: 0, tap: null, tapAt: 0, dragging: false, spent: false, moved: [0, 0], spread: 0 };
let found = [];
let gestures = [];
let wanted = 0b1111111111;

const share = ([x, y]) => [x / view.width, y / view.height];
const from = (a, b) => [b[0] - a[0], b[1] - a[1]];
const apart = (a, b) => Math.hypot(...from(a, b));
// 0 to the right, growing against the clock, in degrees
const angleOf = ([x, y]) => (x === 0 && y === 0 ? 0 : (360 - Math.atan2(y, x) * 180 / Math.PI) % 360);
const between = () => { const [a, b] = [...points.values()]; return from(a, b); };

function touchDown(id, place, when) {
  const where = share(place);
  points.set(id, where);
  if (points.size === 1) {
    const again = hand.tap !== null && when - hand.tapAt < AGAIN_WITHIN && apart(hand.tap, where) < AGAIN_NEAR;
    found.push(again ? DOUBLE_TAP : TAP);
    Object.assign(hand, { start: where, since: when, tap: again ? null : where, tapAt: when, dragging: false, spent: false, moved: [0, 0] });
  } else {
    Object.assign(hand, { since: when, dragging: false, spent: true, tap: null, moved: [0, 0] });
    if (points.size === 2) hand.spread = Math.hypot(...between());
  }
}

function touchMove(id, place, when) {
  if (!points.has(id)) return;
  points.set(id, share(place));
  if (points.size === 2) {
    const spread = Math.hypot(...between());
    if (Math.abs(spread - hand.spread) >= PINCHES) {
      found.push(spread < hand.spread ? PINCH_IN : PINCH_OUT);
      hand.spread = spread;
    }
  } else if (!hand.spent) {
    hand.moved = from(hand.start, points.get(id));
    if (!hand.dragging && when - hand.since > DRAGS_AFTER && Math.hypot(...hand.moved) >= MOVES) hand.dragging = true;
  }
}

function touchUp(id, place, when) {
  if (!points.has(id)) return;
  touchMove(id, place, when);
  points.delete(id);
  if (points.size > 0 || hand.spent || hand.dragging) return;
  const far = Math.hypot(...hand.moved);
  if (far < MOVES || far * 1000 / (when - hand.since) <= SWIPE_SPEED) return;
  const angle = angleOf(hand.moved);
  found.push(angle < 30 || angle > 330 ? SWIPE_RIGHT : angle <= 150 ? SWIPE_UP : angle < 210 ? SWIPE_LEFT : SWIPE_DOWN);
  hand.tap = null;
}

function touchesGone() {
  points.clear();
  hand.dragging = false;
}

// A frame in which nothing new was made is one more of holding or dragging
function pollGestures() {
  gestures = found;
  found = [];
  if (gestures.length === 0) {
    if (points.size === 1 && !hand.spent) gestures = [hand.dragging ? DRAG : HOLD];
    else if (points.size === 2) gestures = [HOLD];
  }
  gestures = gestures.filter((gesture) => wanted & (1 << gesture));
}

function onDown(event) {
  const [x, y] = at(event);
  if (event.pointerType === "touch") {
    now.set(event.pointerId, [x, y]);
    touchDown(event.pointerId, [x, y], event.timeStamp);
    if (!event.isPrimary) return;
    press(0);
  } else {
    press(BUTTONS[event.button] ?? 0);
    if (event.button === 0) touchDown(MOUSE, [x, y], event.timeStamp);
    if (wantsLock && !mouse.locked) lock();
  }
  mouse.x = x;
  mouse.y = y;
  view.canvas.setPointerCapture?.(event.pointerId);
  event.preventDefault();
  view.canvas.focus({ preventScroll: true });
}

function onMove(event) {
  if (event.pointerType === "touch") {
    if (now.has(event.pointerId)) now.set(event.pointerId, at(event));
    touchMove(event.pointerId, at(event), event.timeStamp);
    if (!event.isPrimary) return;
  } else if (event.buttons !== undefined && event.button >= 0) {
    // One button more or less while another is held comes as a move
    const button = BUTTONS[event.button] ?? 0;
    const down = event.buttons & [1, 4, 2, 8, 16][event.button];
    if (down) press(button); else lift(button);
    if (event.button === 0) (down ? touchDown : touchUp)(MOUSE, at(event), event.timeStamp);
  }
  if (mouse.locked) {
    coming.turnX += event.movementX * unit();
    coming.turnY += event.movementY * unit();
    return;
  }
  [mouse.x, mouse.y] = at(event);
  if (event.pointerType !== "touch") touchMove(MOUSE, [mouse.x, mouse.y], event.timeStamp);
}

function onUp(event) {
  touchUp(event.pointerType === "touch" ? event.pointerId : MOUSE, at(event), event.timeStamp);
  if (event.pointerType === "touch") {
    now.delete(event.pointerId);
    if (event.isPrimary) lift(0);
    return;
  }
  lift(BUTTONS[event.button] ?? 0);
}

function onCancel(event) {
  now.delete(event.pointerId);
  touchesGone();
  for (const button of [...mouse.down]) lift(button);
}

function onWheel(event) {
  const notch = event.deltaMode === 0 ? 100 : event.deltaMode === 1 ? 3 : 1;
  coming.wheelX -= event.deltaX / notch;
  coming.wheelY -= event.deltaY / notch;
  event.preventDefault();
}

const onEnter = () => { mouse.inside = true; };
const onLeave = () => { mouse.inside = false; };
const onMenu = (event) => event.preventDefault();
const onBlur = () => { for (const button of [...mouse.down]) lift(button); now.clear(); touchesGone(); };
const onLock = () => { mouse.locked = view.canvas !== null && document.pointerLockElement === view.canvas; };
const lock = () => { view.canvas?.requestPointerLock()?.catch?.(() => {}); };

const EVENTS = [["pointerdown", onDown], ["pointermove", onMove], ["pointerup", onUp], ["pointercancel", onCancel],
  ["pointerenter", onEnter], ["pointerleave", onLeave], ["wheel", onWheel], ["contextmenu", onMenu]];

const showCursor = () => { if (view.canvas) view.canvas.style.cursor = hidden ? "none" : CURSORS[cursor] ?? "default"; };

function open() {
  for (const [name, act] of EVENTS) view.canvas.addEventListener(name, act, { passive: false });
  addEventListener("blur", onBlur);
  document.addEventListener("pointerlockchange", onLock);
  showCursor();
}

function close() {
  for (const [name, act] of EVENTS) view.canvas.removeEventListener(name, act);
  removeEventListener("blur", onBlur);
  document.removeEventListener("pointerlockchange", onLock);
  if (mouse.locked) document.exitPointerLock();
  wantsLock = mouse.locked = hidden = false;
  cursor = 0;
  onBlur();
  poll();
}

// A gamepad's buttons in the standard layout, as the numbers of the unit's PadButton
const PAD_BUTTONS = [7, 6, 8, 5, 9, 11, 10, 12, 13, 15, 16, 17, 1, 3, 4, 2, 14];

// The gamepads the browser tells of. A page shown inside another site may be forbidden to ask, and
// the question is then an error: it has none
function gamepads() {
  try { return [...navigator.getGamepads()]; } catch { return []; }
}

// What came since the last frame is this frame's
function poll() {
  mouse.pressed = coming.pressed;
  mouse.released = coming.released;
  mouse.wheelX = coming.wheelX;
  mouse.wheelY = coming.wheelY;
  if (mouse.locked) { mouse.x += coming.turnX; mouse.y += coming.turnY; }
  mouse.dx = mouse.x - mouse.lastX;
  mouse.dy = mouse.y - mouse.lastY;
  mouse.lastX = mouse.x;
  mouse.lastY = mouse.y;
  coming = fresh();
  touches = [...now].map(([id, [x, y]]) => [id, x, y]);
  pollGestures();
  pads = gamepads().map((pad, index) => {
    if (!pad || !pad.connected) return null;
    const down = new Set();
    pad.buttons.forEach((button, i) => { if (button.pressed) down.add(PAD_BUTTONS[i] ?? 0); });
    return { pad, down, before: pads[index]?.down ?? new Set() };
  });
}

view.onOpen.push(open);
view.onPoll.push(poll);
view.onClose.push(close);
// The window may be open before the first routine here is called
if (view.canvas) open();

// what: 0 down, 1 pressed, 2 released
export const MouseIs = (button, what) => (what === 0 ? mouse.down : what === 1 ? mouse.pressed : mouse.released).has(button);
// 0, 1: where; 2, 3: how far since the last frame; 4, 5: the wheel
export const MouseValue = (what) => [mouse.x, mouse.y, mouse.dx, mouse.dy, mouse.wheelX, mouse.wheelY][what];
export const MouseInside = () => mouse.inside;
export const MouseLocked = () => mouse.locked;
export const MouseLock = (on) => {
  wantsLock = on;
  if (on) lock(); else if (document.pointerLockElement) document.exitPointerLock();
};
export const MouseCursor = (shape) => { cursor = shape; showCursor(); };
export const MouseHide = (on) => { hidden = on; showCursor(); };
export const MouseHidden = () => hidden || mouse.locked;

export const TouchCount = () => touches.length;
// 0: its number, 1, 2: where
export const TouchValue = (index, what) => touches[index]?.[what] ?? (what === 0 ? -1 : 0);

export const GestureEnable = (mask) => { wanted = mask; };
export const GestureIs = (gesture) => gestures.includes(gesture);
// The last of this frame, -1 for none
export const GestureLast = () => gestures.at(-1) ?? -1;
// 0: how long it is held; 1, 2: how far it was dragged; 3: that way's angle; 4, 5: from the first
// finger to the second; 6: that way's angle
export function GestureValue(what) {
  if (what === 0) return gestures.includes(HOLD) ? (performance.now() - hand.since) / 1000 : 0;
  if (what < 4) return [...hand.moved, angleOf(hand.moved)][what - 1];
  const way = points.size === 2 ? between() : [0, 0];
  return [...way, angleOf(way)][what - 4];
}

export const PadThere = (index) => !!pads[index];
export const PadName = (index) => pads[index]?.pad.id ?? "";
// what: 0 down, 1 pressed, 2 released
export const PadIs = (index, button, what) => {
  const pad = pads[index];
  if (!pad) return false;
  const down = pad.down.has(button);
  return what === 0 ? down : what === 1 ? down && !pad.before.has(button) : !down && pad.before.has(button);
};
export const PadNext = () => {
  for (const pad of pads) if (pad) for (const button of pad.down) if (!pad.before.has(button)) return button;
  return 0;
};
export const PadAxisCount = (index) => pads[index]?.pad.axes.length ?? 0;
export const PadAxisAt = (index, axis) => {
  const pad = pads[index]?.pad;
  if (!pad) return axis >= 4 ? -1 : 0;
  return axis >= 4 ? (pad.buttons[axis + 2]?.value ?? 0) * 2 - 1 : pad.axes[axis] ?? 0;
};
export const PadVibrate = (index, left, right, seconds) => {
  pads[index]?.pad.vibrationActuator?.playEffect("dual-rumble",
    { duration: seconds * 1000, strongMagnitude: left, weakMagnitude: right })?.catch(() => {});
};

export async function KeyName(code) {
  try { return (await navigator.keyboard.getLayoutMap()).get(code) ?? ""; } catch { return ""; }
}

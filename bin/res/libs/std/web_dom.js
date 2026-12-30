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
  web_dom.js - the page's side of System.Web.DOM.Ext: its elements looked up,
  made and changed, what a person does with them told to the program, and the
  time a program of a page waits for it.
*******************************************************************************/

const SVG = "http://www.w3.org/2000/svg";

// By element: the event's name and what listens to it because of On, for Off
const heard = new WeakMap();
// By element: the `display` it had of its own before Hide
const shown = new WeakMap();
const timers = new Map();
let timed = 0;
// Run's way back, while it waits, and whether Quit came before it
let leave = null;
let over = false;

const need = (element) => {
  if (element === null) throw new Error("there is no element: Find found none, or this one was never set");
  return element;
};

// ---- found and made ----

export const DOMFind = (selector) => document.querySelector(selector);
export const DOMFindAll = (selector) => [...document.querySelectorAll(selector)];
export const DOMFindIn = (element, selector) => need(element).querySelector(selector);
export const DOMFindAllIn = (element, selector) => [...need(element).querySelectorAll(selector)];
export const DOMBody = () => document.body;
export const DOMMake = (tag) => (tag === "svg" ? document.createElementNS(SVG, tag) : document.createElement(tag));

// What is drawn inside an <svg> is of its own kind of element
export function DOMAdd(element, tag) {
  const inside = need(element).namespaceURI === SVG && element.localName !== "foreignObject";
  return element.appendChild(inside ? document.createElementNS(SVG, tag) : DOMMake(tag));
}
export const DOMInsert = (element, child, before) => { need(element).insertBefore(need(child), before); };
export const DOMRemove = (element) => { need(element).remove(); };
export const DOMClear = (element) => { need(element).replaceChildren(); };
export const DOMParent = (element) => need(element).parentElement;
export const DOMChildren = (element) => [...need(element).children];

// ---- what it says and holds ----

export const DOMTag = (element) => need(element).localName;
export const DOMText = (element) => need(element).textContent;
export const DOMSetText = (element, text) => { need(element).textContent = text; };
export const DOMHTML = (element) => need(element).innerHTML;
export const DOMSetHTML = (element, html) => { need(element).innerHTML = html; };
export const DOMValue = (element) => String(need(element).value ?? "");
export const DOMSetValue = (element, value) => { need(element).value = value; };
export const DOMChecked = (element) => need(element).checked === true;
export const DOMSetChecked = (element, on) => { need(element).checked = on; };
export const DOMAttribute = (element, name) => need(element).getAttribute(name) ?? "";
export const DOMHasAttribute = (element, name) => need(element).hasAttribute(name);
export const DOMSetAttribute = (element, name, value) => { need(element).setAttribute(name, value); };
export const DOMDropAttribute = (element, name) => { need(element).removeAttribute(name); };

// ---- how it looks ----

export const DOMStyle = (element, name) => getComputedStyle(need(element)).getPropertyValue(name);
export const DOMSetStyle = (element, name, value) => { need(element).style.setProperty(name, value); };
const words = (names) => names.split(/\s+/).filter((name) => name !== "");
// what: 0 taken away, 1 given, 2 the other of the two
export function DOMClass(element, names, what) {
  const list = need(element).classList;
  for (const name of words(names)) {
    if (what === 2) list.toggle(name); else list.toggle(name, what === 1);
  }
}
export const DOMHasClass = (element, names) => words(names).every((name) => need(element).classList.contains(name));

export function DOMShow(element, on) {
  const style = need(element).style;
  if (!on) {
    if (!shown.has(element)) shown.set(element, style.display);
    style.setProperty("display", "none", "important");
    return;
  }
  if (shown.has(element)) {
    style.display = "";
    style.display = shown.get(element);
    shown.delete(element);
  }
  element.removeAttribute("hidden");
  // the page's own style hides it: as if it did not
  if (getComputedStyle(element).display === "none") style.setProperty("display", "revert", "important");
}
export const DOMVisible = (element) =>
  need(element).getClientRects().length > 0 && getComputedStyle(element).visibility === "visible";
export const DOMFocus = (element, on) => { if (on) need(element).focus(); else need(element).blur(); };
export const DOMFocused = (element) => document.activeElement === need(element);
export const DOMEnabled = (element) => !need(element).matches(":disabled");
export const DOMSetEnabled = (element, on) => { need(element).disabled = !on; };
export function DOMBounds(element) {
  const box = need(element).getBoundingClientRect();
  return [box.x, box.y, box.width, box.height];
}
export const DOMScrollTo = (element) => { need(element).scrollIntoView({ block: "nearest", inline: "nearest" }); };

// ---- what a person does with it ----

function listen(element, name, act) {
  need(element).addEventListener(name, act);
  let names = heard.get(element);
  if (names === undefined) heard.set(element, names = new Map());
  if (names.has(name)) names.get(name).push(act); else names.set(name, [act]);
}
export const DOMOn = (element, name, act) => listen(element, name, (event) => act(event));
export const DOMOnAct = (element, name, act) => listen(element, name, () => act());
export const DOMOnValue = (element, name, act) => listen(element, name, (event) => act(String(event.target.value ?? "")));
export const DOMOnKey = (element, act) => listen(element, "keydown", (event) => act(event.key));
// The page stays: what a form is for is the program's
export const DOMOnSubmit = (element, act) => listen(element, "submit", (event) => { event.preventDefault(); act(); });
export function DOMOff(element, name) {
  const names = heard.get(need(element));
  for (const act of names?.get(name) ?? []) element.removeEventListener(name, act);
  names?.delete(name);
}

export const EventElement = (event) => (event?.target instanceof Element ? event.target : null);
export const EventKey = (event) => event?.key ?? "";
// what: 0, 1 the place in the page, 2 the button; 0 for an event that has none
export const EventValue = (event, what) => event?.[["clientX", "clientY", "button"][what]] ?? 0;
export const EventHeld = (event, what) => event?.[["shiftKey", "ctrlKey", "altKey", "metaKey"][what]] === true;

// ---- the page ----

export const PageTitle = () => document.title;
export const PageSetTitle = (text) => { document.title = text; };
export const PageParameter = (name) => new URLSearchParams(location.search).get(name) ?? "";
export function PageAddStyle(css) {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  return style;
}

export async function PageRun() {
  if (!over) await new Promise((go) => { leave = go; });
  leave = null;
  over = false;
}
export function PageQuit() {
  over = true;
  leave?.();
}

export function PageTimer(seconds, again, act) {
  const id = ++timed;
  const time = Math.max(0, seconds * 1000);
  timers.set(id, again ? setInterval(() => act(), time) : setTimeout(() => { timers.delete(id); act(); }, time));
  return id;
}
export function PageCancel(id) {
  // the browser keeps one list for both kinds
  clearTimeout(timers.get(id));
  timers.delete(id);
}
// The program is over, in whatever way (adam_page.js)
addEventListener("adam-end", () => { for (const id of [...timers.keys()]) PageCancel(id); });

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
  adam_page.js - A wasm64 program's page: its host's shell in a browser

  Written after adam_host.js into the program's own <name>.js, a module the
  page names; the program is the <name>.wasm beside that script. Between the
  two adam writes what is this program's alone (adam_libraries.js here, a
  file only by name): the libraries it calls and which build it is. What the
  page may have (index.html is a template, res/wasm/page):
    an element with the id "adam-text"   where the program's text goes
  Without one the text goes to the browser's console alone. A browser that
  cannot run the program is told of in the page itself, on any page: the
  template's own check does it first (an old browser reads that one even
  where it does not read this script) and says so by adamRefused. A page has no
  standard input, no environment and one argument, the program's name; the
  one `adam build -r` opens is joined to the terminal it was started from:
  its address holds a word (adam-run) only that start knows, and the server
  behind it has the rest (adam_link.js).
*******************************************************************************/

import { adamHost, adamInput } from "./adam_host.js";
import { adamSameBuild, adamLibraries } from "./adam_libraries.js";

const SCRIPT = new URL(import.meta.url);
const NAME = decodeURIComponent(SCRIPT.pathname.split("/").pop()).replace(/\.js$/, "");
// Lines the page keeps: older ones go, so a program that prints for hours stays quick
const PAGE_LINES = 5000;
// A terminal's escape sequences, which mean nothing on a page
const TERMINAL_CODES = /\x1b(?:\[[0-?]*[ -/]*[@-~]|\][^\x07\x1b]*(?:\x07|\x1b\\)|[@-Z\\^_])/g;

// A module with a 64-bit memory and nothing else: a browser without them does not take it
const MEMORY64 = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 5, 3, 1, 4, 1]);
// What a person can do about it (page/index.html, the template, says the same)
const REFUSED = "This browser cannot run this program: it needs 64-bit WebAssembly.\n\n" +
  "Use Chrome or Edge 137, Firefox 153, or a later one. Safari does not have it yet.";

// True when the browser has what every program needs: 64-bit memory, and a program that waits
// (one whose owner switched WebAssembly off has none of it at all)
const pageRuns = () => typeof WebAssembly === "object" && "Suspending" in WebAssembly && WebAssembly.validate(MEMORY64);

// REFUSED on a page with no place for the program's text, over what it shows
function pageRefuse() {
  const box = document.createElement("div");
  box.setAttribute("role", "alert");
  box.style.cssText = "position: fixed; inset: 0; z-index: 2147483647; display: grid; place-items: center; padding: 24px;" +
    "background: #0c131f; color: #e4ecf6; font: 16px/1.6 system-ui, sans-serif; white-space: pre-wrap; text-align: center";
  box.textContent = REFUSED;
  document.body.append(box);
}

// The program's text in the page and in the browser's console, a line at a time there
function pageText() {
  const place = document.getElementById("adam-text");
  // By stream (1 output, 2 error): its bytes made text, its line so far, that line's element
  const streams = [1, 2].map(() => ({ decoder: new TextDecoder(), line: "", element: null }));
  let changed = false;

  function show() {
    changed = false;
    const atEnd = place.scrollTop + place.clientHeight >= place.scrollHeight - 4;
    for (const stream of streams) if (stream.element !== null) stream.element.textContent = stream.line;
    while (place.childElementCount > PAGE_LINES) place.firstElementChild.remove();
    if (atEnd) place.scrollTop = place.scrollHeight;
  }

  function write(file, bytes) {
    const stream = streams[file === 2 ? 1 : 0];
    const text = stream.decoder.decode(bytes, { stream: true }).replace(TERMINAL_CODES, "");
    const lines = text.replace(/\r\n/g, "\n").split("\n");
    lines.forEach((part, index) => {
      // a return begins the line again, as a terminal has it
      const again = part.lastIndexOf("\r");
      stream.line = again >= 0 ? part.slice(again + 1) : stream.line + part;
      if (place !== null && stream.element === null && stream.line !== "") add(stream, file);
      if (index === lines.length - 1) return;
      if (place !== null) {
        if (stream.element === null) add(stream, file);
        stream.element.textContent = stream.line + "\n";
      }
      (file === 2 ? console.error : console.log)(stream.line);
      stream.line = "";
      stream.element = null;
    });
    if (place !== null && !changed) {
      changed = true;
      requestAnimationFrame(show);
    }
  }

  function add(stream, file) {
    stream.element = document.createElement("div");
    if (file === 2) stream.element.className = "adam-error";
    place.append(stream.element);
  }

  // What a last line without its end still holds
  function end() {
    if (streams[0].line !== "") console.log(streams[0].line);
    if (streams[1].line !== "") console.error(streams[1].line);
    if (place !== null) show();
  }

  return { write, end };
}

// The terminal behind `adam build -r`; null on any other page
async function pageLink() {
  const word = new URLSearchParams(location.search).get("adam-run");
  if (location.hostname !== "127.0.0.1" || !/^[0-9a-f]{32}$/.test(word ?? "")) return null;
  return (await import(`/adam/${word}/link.js`)).adamLink();
}

// The WebAssembly module at `path` beside the script
async function pageModule(path) {
  const answer = await fetch(new URL(path, SCRIPT));
  if (!answer.ok) throw new Error(`${answer.url}: ${answer.status} ${answer.statusText}`);
  // a server that does not know the type still gives the bytes
  if ((answer.headers.get("Content-Type") ?? "").startsWith("application/wasm")) {
    return WebAssembly.compileStreaming(answer);
  }
  return WebAssembly.compile(await answer.arrayBuffer());
}

async function pageRun() {
  const text = pageText();
  const link = await pageLink();
  const input = link !== null ? link.input(adamInput) : null;
  const none = new Uint8Array(0);
  const write = (file, bytes) => {
    if (link !== null) link.write(file, bytes);
    // the page has said it already
    if (!globalThis.adamRefused) text.write(file, bytes);
  };
  const shell = { // pieces
    args: [NAME, ...(link !== null ? link.args : [])],
    env: {},
    // the memory these bytes are in moves on: what is kept of them is a copy
    write: (file, bytes) => write(file, bytes.slice()),
    terminal: (file) => link !== null ? link.terminals[file] : 0,
    columns: () => link !== null ? link.columns() : 0,
    rows: () => link !== null ? link.rows() : 0,
    read: async (room) => input !== null ? input.read(room) : none,
    inputReady: async (milliseconds) => input !== null ? input.ready(milliseconds) : true,
    keys: (on) => link !== null && link.keys(on, input),
    keyReady: () => input !== null && input.keyReady(),
    dropKeys: () => { if (input !== null) input.drop(); },
    key: async (room) => input !== null ? input.key(room) : none,
    random(bytes) {
      // the source gives 64 KB a call
      for (let at = 0; at < bytes.length; at += 65536) crypto.getRandomValues(bytes.subarray(at, at + 65536));
      return true;
    },
    system: () => navigator.userAgent,
    processors: () => navigator.hardwareConcurrency ?? 1,
    memory: () => (navigator.deviceMemory ?? 0) * 1073741824,
    base: SCRIPT,
  };
  let code = 1;
  try {
    if (!pageRuns()) {
      if (!globalThis.adamRefused && document.getElementById("adam-text") === null) pageRefuse();
      throw new Error(REFUSED);
    }
    const host = adamHost(shell);
    const module = await pageModule(encodeURIComponent(NAME) + ".wasm");
    adamSameBuild(module, NAME);
    const instance = await WebAssembly.instantiate(module, { ...host.imports, ...await adamLibraries(pageModule) });
    code = await host.run(instance, module);
  } catch (error) {
    write(2, new TextEncoder().encode(String(error.message ?? error) + "\n"));
  }
  text.end();
  // For a script of the program's that goes on by itself: a sound that still plays
  dispatchEvent(new Event("adam-end"));
  if (link !== null) link.end(code);
}

pageRun();

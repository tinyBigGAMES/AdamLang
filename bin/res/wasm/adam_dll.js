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
  adam_dll.js - A wasm64 dll's script: its routines as JavaScript calls them

  Written after adam_host.js and adam_files.js into the dll's own <name>.js,
  a module any page or Node program imports:
    import { Step, LoadAsync } from "./physics.js";
  The dll is loaded and started as the script is imported. Each routine is
  there twice: Step(..) answers at once, await StepAsync(..) is for one that
  waits (it sleeps, reads, calls an async function of yours); calls of the
  second kind follow one another. What stands after this in the script is
  the dll's own (Adam.Wasm.Glue): one adamRoutine for each.

  A raise nothing in the dll took is a JavaScript Error with its text, and
  the dll goes on. A fault or an exit ends the dll: every later call says so.
  Text the dll prints is the console's, a line at a time.
*******************************************************************************/

import { adamHost } from "./adam_host.js";
import { SCRIPT, adamModule } from "./adam_files.js";
import { adamSameBuild, adamLibraries } from "./adam_libraries.js";

const NAME = decodeURIComponent(SCRIPT.pathname.split("/").pop()).replace(/\.js$/, "");
// Why the dll takes no more calls, null while it does; the texts and arrays made for the calls
// it is in; the last of the calls that wait for one another
let adamOver = null;
const adamLent = [];
let adamTurn = Promise.resolve();

// The console as standard output and error, whole lines
function consoleWrite() {
  const streams = [1, 2].map(() => ({ decoder: new TextDecoder(), line: "" }));
  return (file, bytes) => {
    const stream = streams[file === 2 ? 1 : 0];
    const lines = (stream.line + stream.decoder.decode(bytes.slice(), { stream: true })).split("\n");
    stream.line = lines.pop();
    for (const line of lines) (file === 2 ? console.error : console.log)(line.replace(/\r$/, ""));
  };
}

const adamShell = { // pieces
  args: [NAME],
  env: {},
  write: consoleWrite(),
  // a terminal's way: each line as it ends
  terminal: (file) => file === 0 ? 0 : 1,
  columns: () => 0,
  rows: () => 0,
  read: async () => new Uint8Array(0),
  inputReady: async () => true,
  keys: () => false,
  keyReady: () => false,
  dropKeys: () => {},
  key: async () => new Uint8Array(0),
  random(bytes) {
    // the source gives 64 KB a call
    for (let at = 0; at < bytes.length; at += 65536) crypto.getRandomValues(bytes.subarray(at, at + 65536));
    return true;
  },
  system: () => globalThis.navigator?.userAgent ?? "JavaScript",
  processors: () => globalThis.navigator?.hardwareConcurrency ?? 1,
  memory: () => (globalThis.navigator?.deviceMemory ?? 0) * 1073741824,
  base: SCRIPT,
  waited: (routine) => async (...values) => {
    try {
      return await routine(...values);
    } finally {
      adamPaused = null;
    }
  },
};

// The text at `at`, which the dll gave: let go of once it is read
function adamTextTaken(at) {
  const text = adamText(at);
  adamProgram.RuntimeHostFree(Number(at));
  return text;
}

// The dll's last words, none after
function adamWords() {
  const count = adamProgram.PlatformHostWordCount();
  return adamDecoder.decode(new Uint8Array(adamProgram.memory.buffer, adamProgram.PlatformHostWords(), count).slice());
}

// `at`, made for a call, let go of when the call ends
function adamLend(at) {
  if (at !== 0n) adamLent.push(Number(at));
  return at;
}

// The numbers of `value` in the dll's memory as a `const array of` parameter takes them: the
// address of their address and count. A plain array is taken when each item is such a number
function adamLendArray(who, value, Numbers) {
  let numbers = value;
  if (!(value instanceof Numbers)) {
    if (!Array.isArray(value)) throw adamWrong(who, value, `an array or a ${Numbers.name}`);
    const wanted = typeof new Numbers(1)[0];
    value.forEach((item, index) => {
      const held = new Numbers(1);
      if (typeof item === wanted) held[0] = item;
      if (typeof item !== wanted || (Numbers !== Float32Array && !Object.is(held[0], item) && held[0] !== item)) {
        throw adamWrong(`${who} an array whose item ${index} is`, item, `a number a ${Numbers.name} holds`);
      }
    });
    numbers = Numbers.from(value);
  }
  // one block: the view (16 bytes), then the numbers
  const at = adamProgram.RuntimeHostText(16 + numbers.byteLength) + 16;
  adamLend(BigInt(at - 16));
  const { buffer } = adamProgram.memory;
  const view = new DataView(buffer, at, 16);
  view.setBigInt64(0, BigInt(at + 16), true);
  view.setBigInt64(8, BigInt(numbers.length), true);
  new Numbers(buffer, at + 16, numbers.length).set(numbers);
  return BigInt(at);
}

// What a routine with a value JavaScript has none for throws
function adamRefused(name) {
  throw new TypeError(`${name} takes or gives a value JavaScript has none for: give a record's fields one by one, or its address as a ptr`);
}

// `error`, which a call let out, as who called is given it; `mark`: PlatformHostIn's as it began
function adamOut(error, mark) {
  if (error instanceof WebAssembly.Exception) {
    adamProgram.PlatformHostBack(mark);
    const text = adamTextTaken(adamProgram.RuntimeHostCaught(mark - mark % 2));
    const calls = adamWords().trimEnd();
    return new Error(calls === "" ? text : `${text}\n${calls}`);
  }
  if (error instanceof AdamExit) {
    // a dll it calls ended it
    adamOver = `exit code ${error.code}`;
    return new Error(`${NAME} has ended: ${adamOver}`);
  }
  if (!(error instanceof WebAssembly.RuntimeError || error instanceof RangeError)) return error;
  if (adamProgram.PlatformHostEnded() < 0) {
    // a trap: the dll says itself what it was, with its own lines
    adamTrap = error;
    try {
      adamProgram.PlatformHostTrap(faultKind(error));
    } catch {
      // it ends there
    }
  }
  const words = adamWords().trim();
  adamOver = words !== "" ? words : `exit code ${adamProgram.PlatformHostEnded()}`;
  return new Error(`${NAME} has ended: ${adamOver}`, { cause: error });
}

// One routine: `call` runs it, given(..values) makes what it takes, taken(value) what it gives.
// now() is Step, later() StepAsync
function adamRoutine(name, call, given, taken) {
  const begin = (mayWait) => {
    if (adamOver !== null) throw new Error(`${NAME} has ended: ${adamOver}`);
    if (adamPaused !== null) throw new Error(`${adamPaused}Async is still waiting: await it before calling ${name}`);
    const before = [adamMayWait, adamCalled, adamLent.length, adamProgram.PlatformHostIn()];
    adamMayWait = mayWait;
    adamCalled = name;
    return before;
  };
  const end = (before) => {
    adamMayWait = before[0];
    adamCalled = before[1];
    if (adamOver !== null) return;
    adamProgram.PlatformHostBack(before[3]);
    while (adamLent.length > before[2]) adamProgram.RuntimeHostFree(adamLent.pop());
  };
  return {
    now(...values) {
      const before = begin(false);
      try {
        return taken(call(...given(...values)));
      } catch (error) {
        throw adamOut(error, before[3]);
      } finally {
        end(before);
      }
    },
    later(...values) {
      const turn = adamTurn.then(async () => {
        if (!("promising" in WebAssembly)) {
          throw new Error(`${name}Async needs a newer browser: Chrome or Edge 137, Firefox 153, or a later one.`);
        }
        const before = begin(true);
        try {
          return taken(await new Promise((resolve, reject) => {
            adamFail = reject;
            WebAssembly.promising(call)(...given(...values)).then(resolve, reject);
          }));
        } catch (error) {
          throw adamOut(error, before[3]);
        } finally {
          adamFail = null;
          adamPaused = null;
          end(before);
        }
      });
      adamTurn = turn.catch(() => {});
      return turn;
    },
  };
}

if (!(Error.stackTraceLimit >= TRACE_CALLS)) Error.stackTraceLimit = TRACE_CALLS;
const adamDLL = await adamModule(encodeURIComponent(NAME) + ".wasm");
adamSameBuild(adamDLL, NAME);
const adamImports = adamHost(adamShell).imports;
adamProgram = (await WebAssembly.instantiate(adamDLL, { ...adamImports, ...await adamLibraries(adamModule) })).exports;
// the dlls it calls first, in one that has any
const adamStart = adamImports.adam_host["host_library_start"];
if (adamStart !== undefined) {
  adamMayWait = "promising" in WebAssembly;
  adamCalled = NAME;
  const lacks = await adamStart(adamDLL);
  adamMayWait = false;
  if (lacks !== "") throw new Error(lacks);
}
// its start and its end, as a loader calls a dll's entry: 1 and 0
const adamEntry = (event) => adamRoutine(NAME, adamProgram.__adam_dll_entry, () => [0n, event, 0n], () => {});
await ("promising" in WebAssembly ? adamEntry(1).later() : adamEntry(1).now());

const memory = adamProgram.memory;
const adamAlloc = (count) => Number(adamProgram.adam_alloc(BigInt(count)));
const adamFree = (at) => adamProgram.adam_free(BigInt(at));
// The dll's end: what its units do as it ends is done, and no routine runs after
function adamEnd() {
  if (adamOver !== null) return;
  adamEntry(0).now();
  const endDLLs = adamImports.adam_host["host_library_end_now"];
  if (endDLLs !== undefined) endDLLs();
  adamOver = "adam_end was called";
}
export { memory, adamAlloc as "adam_alloc", adamFree as "adam_free", adamEnd as "adam_end" };

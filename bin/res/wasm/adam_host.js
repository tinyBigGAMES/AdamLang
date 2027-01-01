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
  adam_host.js - What a wasm64 program asks of whoever loads it

  adamHost(shell) gives the program's imports (the module "adam_host", its
  contract: System.Runtime.Wasm64 and System.Wasm64 say what each routine
  means) and runs it. What differs between a page and Node is the shell's:
    args                 the program's name, then its arguments
    write(file, bytes)   to standard output (1) or error (2), at once
    terminal(file)       0 none, 1 a terminal, 2 one that takes escapes
    columns(), rows()    the terminal's size, 0 for none
    read(room), key(room)   bytes of standard input / of the next key; a
                         promise of them, none at the end
    inputReady(ms)       a promise: whether there is something to read
    keys(on), keyReady(), dropKeys()   the keyboard in key mode
    env                  an object of the environment's variables
    random(bytes)        filled with bytes no one can guess
    system(), processors(), memory()   what the program runs in and on
    base                 the address the program's files lie beside
    waited(routine)      a dll's only: `routine` with what has to be done once
                         it has been waited for
  The dlls in a program's memory are adamShelf's: those its `external`
  clauses name are there before its first line and end after its last one,
  those System.DynamicLibrary opens come while it runs.
  Every number of the contract is a plain number, an address too: a program's
  memory ends far below 2^53.

  Below it are the values a program's own JavaScript is given and gives back
  (adamText and the rest), which the script written for a program calls
  (Adam.Wasm.Glue): a value of another kind than its Adam heading says is an
  error, never a guess, and what is thrown is raised in the program.

  Adam copies this file into a program with only what the program uses, so
  its layout counts: a routine or a constant begins at the margin or one
  indent in, and a member of an object marked "// pieces" two in.
*******************************************************************************/

import { adamDisk } from "./adam_disk.js";

const adamEncoder = new TextEncoder();
const adamDecoder = new TextDecoder();
// The running program's exports; the call an async routine was begun from, while its error is
// raised
let adamProgram = null;
let adamFrom = null;
// The trap being reported
let adamTrap = null;
// A dll's: what takes the error of a stack of its own
let adamFail = null;
// What the code in one memory has together, a program and the dlls in it (each has a script of
// its own, adamShelf gives it this):
//   mayWait, called, paused   whether the call it is in may wait, the routine called (null: by
//                             JavaScript, a callback), a dll's that is waiting now
//   refuse                    raises an error in the code that was called: whoever called it is
//                             told by that code's own script
//   held, spare               JavaScript's values the program holds (System.JS), each at its
//                             number - 1, and the numbers let go of
//   self                      what the callback running was called on
//   finish, ending            what an end met in a callback goes to (it may give the error to
//                             throw), and what it was: nothing of the program runs on after it
//   watch                     whether a raise of a callback nobody takes ends the program
//   files                     the program's files (adam_disk.js), null until one is asked for
let adamLife = { mayWait: false, called: "", paused: null, refuse: null, held: [], spare: [], self: null, finish: null,
  ending: null, watch: false, files: null };
// Whether JavaScript may no longer call it: its units ended
let adamGone = false;
// The module this script runs, how far its places in the function table moved
let adamLinked = { module: null, first: 0 };
// In a program with dlls in its memory: the file whose calls are its own
let adamImage = null;

// Thrown to leave the program from inside it: its code is where run() ends
class AdamExit {
  constructor(code, halts = false) {
    this.code = code;
    // a dll of the program's ended it: what the program does at its end is still to do
    this.halts = halts;
  }
  // (one thrown by the script of another in the same memory is one too)
  static [Symbol.hasInstance](value) { return typeof value?.halts === "boolean"; }
}

// The calls of a stack trace that are the program's: the place each has in the module's bytes
const WASM_CALL = /([^\s(]*?):?wasm-function\[\d+\]:0x([0-9a-f]+)/g;
// How many calls a trace holds while a program runs
const TRACE_CALLS = 64;

// The scripts met in a trace so far, each whether it is the program's module, and the image
// (adamImage) that was asked of
const adamScripts = new Map();
let adamScriptsOf = null;

// True when a call in the script `name` is one of the program's
function adamIsOwn(name) {
  if (adamScriptsOf !== adamImage) {
    adamScripts.clear();
    adamScriptsOf = adamImage;
  }
  let own = adamScripts.get(name);
  if (own === undefined) {
    const last = decodeURIComponent(name.split("/").pop());
    own = adamImage === null ? name.startsWith("wasm:") || last.endsWith(".wasm") : last.startsWith(adamImage);
    adamScripts.set(name, own);
  }
  return own;
}

// The program's calls in the trace of `error`, the last first: each its byte in the module
const adamCallsOf = (error) => [...error.stack.matchAll(WASM_CALL)].filter((call) => adamImage === null ||
  adamIsOwn(call[1])).map((call) => parseInt(call[2], 16));

// The program's calls that are being made, of at most `count` of all there are. A debug build
// asks at every allocation, and a trace's text costs more than the trace: an engine that gives
// the calls themselves (V8) is asked for those
function adamCallsNow(count) {
  const { stackTraceLimit, prepareStackTrace } = Error;
  Error.stackTraceLimit = count;
  Error.prepareStackTrace = (error, sites) => sites;
  const error = new Error();
  const sites = error.stack;
  Error.stackTraceLimit = stackTraceLimit;
  Error.prepareStackTrace = prepareStackTrace;
  if (!Array.isArray(sites)) return adamCallsOf(error);
  const calls = [];
  for (const site of sites) {
    const name = site.getScriptNameOrSourceURL();
    if (name && adamIsOwn(name)) calls.push(site.getPosition());
  }
  return calls;
}
// Where a wait this long has no end (the most a timer takes)
const LONGEST_WAIT = 0x7fffffff;

const ESCAPE = 0x1b;

// The bytes the first key of `bytes` takes: a character's UTF-8, an escape sequence whole
function keyLength(bytes) {
  const first = bytes[0];
  if (first === ESCAPE && bytes.length > 1) {
    if (bytes[1] === 0x4f) return Math.min(3, bytes.length);
    if (bytes[1] !== 0x5b) return 1 + keyLength(bytes.subarray(1));
    let at = 2;
    while (at < bytes.length && !(bytes[at] >= 0x40 && bytes[at] <= 0x7e)) at++;
    return Math.min(at + 1, bytes.length);
  }
  if (first >= 0xf0) return Math.min(4, bytes.length);
  if (first >= 0xe0) return Math.min(3, bytes.length);
  if (first >= 0xc0) return Math.min(2, bytes.length);
  return 1;
}

// Standard input as a shell gives it: what came and is not taken yet. start(came, ended) begins
// it when it is first asked for: came(bytes) as they come, ended() at its end
export function adamInput(start) {
  let bytes = new Uint8Array(0);
  let begun = false;
  let over = false;
  let wake = [];
  const woken = () => {
    const waiting = wake;
    wake = [];
    for (const each of waiting) each();
  };
  const take = (count) => {
    const taken = bytes.subarray(0, count);
    bytes = bytes.subarray(taken.length);
    return taken;
  };
  const input = {
    begin() {
      if (begun) return;
      begun = true;
      start((more) => {
        const joined = new Uint8Array(bytes.length + more.length);
        joined.set(bytes);
        joined.set(more, bytes.length);
        bytes = joined;
        woken();
      }, () => { over = true; woken(); });
    },
    // Whether something is there or the input has ended, waited for
    ready(milliseconds) {
      input.begin();
      if (bytes.length > 0 || over) return Promise.resolve(true);
      return new Promise((resolve) => {
        const limit = milliseconds < 0 ? LONGEST_WAIT : milliseconds;
        const timer = setTimeout(() => resolve(bytes.length > 0 || over), limit);
        wake.push(() => { clearTimeout(timer); resolve(true); });
      });
    },
    async read(room) {
      await input.ready(-1);
      return take(room);
    },
    async key(room) {
      await input.ready(-1);
      return bytes.length === 0 ? bytes : take(Math.min(keyLength(bytes), room));
    },
    keyReady: () => bytes.length > 0,
    drop() { bytes = new Uint8Array(0); },
  };
  return input;
}

// The kind of fault a trap is (System.Runtime.Wasm64's ADAM_PLATFORM_FAULT_*), by the words
// of the engines
function faultKind(error) {
  if (error instanceof RangeError || /call stack|recursion/i.test(error.message)) return 4;
  if (/divide result|integer overflow|unrepresentable/i.test(error.message)) return 5;
  if (/divide by zero|division by zero/i.test(error.message)) return 2;
  if (/unreachable/i.test(error.message)) return 6;
  if (/bounds|null|signature|indirect call/i.test(error.message)) return 3;
  return 99;
}

// The string whose block is at `at`: its length 8 after that, its bytes 16
function adamText(at) {
  const place = Number(at);
  if (place === 0) return "";
  const { buffer } = adamProgram.memory;
  const count = Number(new DataView(buffer).getBigInt64(place + 8, true));
  return adamDecoder.decode(new Uint8Array(buffer, place + 16, count));
}

// The numbers a `const array of` parameter's view at `at` stands for, as a view of the
// program's own memory: good until the call ends
function adamArray(at, Numbers) {
  const { buffer } = adamProgram.memory;
  const view = new DataView(buffer, Number(at), 16);
  return new Numbers(buffer, Number(view.getBigInt64(0, true)), Number(view.getBigInt64(8, true)));
}

// The strings, the JSObjects, of a `const array of` parameter's view at `at`
function adamTexts(at) {
  return Array.from(adamArray(at, BigInt64Array), (text) => adamText(text));
}
function adamObjects(at) {
  const view = new DataView(adamProgram.memory.buffer, Number(at), 16);
  const first = Number(view.getBigInt64(0, true));
  return Array.from({ length: Number(view.getBigInt64(8, true)) }, (_, index) => adamObject(first + index * 8));
}

// An address
const adamAddress = (at) => Number(BigInt.asUintN(64, at));

// The error of a value that is not what its Adam heading says (`wanted`); `who` begins the
// sentence: "Beep gave", "Step's parameter 1 is"
function adamWrong(who, value, wanted) {
  if (value instanceof Promise) {
    if (who.startsWith("the browser's ")) return new TypeError(`${who} a promise: write 'waits;' after its heading`);
    return new TypeError(who.endsWith(" gave") ?
      `${who} a promise: export it as an async function and the program waits for it` :
      `${who} a promise: await it first`);
  }
  const what = value === null ? "null" : typeof value === "string" ? "a string" : typeof value === "object" ?
    "an object" : typeof value === "function" ? "a function" : `${typeof value === "bigint" ? "BigInt " : ""}${value}`;
  return new TypeError(`${who} ${what}, not ${wanted}`);
}

// What a routine with no result gave
function adamNothing(name, value) {
  if (value instanceof Promise) throw adamWrong(name, value, "nothing");
}

// A whole number from `low` to `high`
function adamInteger(name, value, low, high) {
  if (!Number.isInteger(value) || value < low || value > high) {
    throw adamWrong(name, value, `a whole number from ${low} to ${high}`);
  }
  return value;
}

// A 64-bit number: a BigInt, or a whole number that holds it exactly
function adamLong(name, value, low, high) {
  const long = Number.isSafeInteger(value) ? BigInt(value) : value;
  if (typeof long !== "bigint" || long < low || long > high) {
    throw adamWrong(name, value, `a BigInt from ${low} to ${high}`);
  }
  return long;
}

function adamFloat(name, value) {
  if (typeof value !== "number") throw adamWrong(name, value, "a number");
  return value;
}

function adamBool(name, value) {
  if (typeof value !== "boolean") throw adamWrong(name, value, "true or false");
  return value;
}

// The browser's word for the value `at` of a choices type; and the value whose word `value` is
function adamWord(at, words) {
  if (at < 0 || at >= words.length) throw new TypeError(`${at} is no value of the choices type it was given for`);
  return words[at];
}
function adamChoice(who, value, words) {
  const at = words.indexOf(value);
  if (at >= 0) return at;
  const wanted = `one of ${words.map((word) => JSON.stringify(word)).join(", ")}`;
  throw typeof value === "string" ? new TypeError(`${who} ${JSON.stringify(value)}, not ${wanted}`) :
    adamWrong(who, value, wanted);
}

// The class the page has by `name`, "WebAssembly.Module" one in another object
function adamClass(name) {
  let found = globalThis;
  for (const part of name.split(".")) found = found?.[part];
  if (found === undefined || found === null) throw new TypeError(`this browser has no ${name}`);
  return found;
}

// A string of the program made of `text`: its address
function adamString(name, text) {
  if (typeof text !== "string") throw adamWrong(name, text, "a string");
  const bytes = adamEncoder.encode(text);
  const at = adamProgram.RuntimeHostText(bytes.length);
  if (bytes.length > 0) new Uint8Array(adamProgram.memory.buffer, at + 16, bytes.length).set(bytes);
  return BigInt(at);
}

// The numbers of `value` as a `Numbers`: one as it is, an ArrayBuffer's bytes, or an array of any
// kind whose every item such a number holds exactly (a float32 the nearest one)
function adamNumbersOf(who, value, Numbers) {
  if (value instanceof ArrayBuffer && value.byteLength % Numbers.BYTES_PER_ELEMENT === 0) return new Numbers(value);
  if (value instanceof Numbers) {
    // the program's own memory may move while it is copied from
    return value.buffer === adamProgram.memory.buffer ? value.slice() : value;
  }
  // a picture's bytes (ImageData)
  if (Numbers === Uint8Array && value instanceof Uint8ClampedArray) {
    return new Uint8Array(value.buffer, value.byteOffset, value.length);
  }
  const isList = Array.isArray(value) || (ArrayBuffer.isView(value) && !(value instanceof DataView));
  const kind = `${Numbers.name.startsWith("I") ? "an" : "a"} ${Numbers.name}`;
  if (!isList) throw adamWrong(who, value, `an array or ${kind}`);
  const held = new Numbers(1);
  const wanted = typeof held[0];
  value.forEach((item, index) => {
    if (typeof item === wanted) held[0] = item;
    if (typeof item !== wanted || (Numbers !== Float32Array && !Object.is(held[0], item) && held[0] !== item)) {
      throw adamWrong(`${who} an array whose item ${index} is`, item, `a number ${kind} holds`);
    }
  });
  return Numbers.from(value);
}

// An array of the program made of the numbers of `value`: its address. Its block is a string's,
// the length counted in numbers
function adamNumbers(who, value, Numbers) {
  const numbers = adamNumbersOf(who, value, Numbers);
  const at = adamProgram.RuntimeHostText(numbers.byteLength);
  if (numbers.length > 0) {
    const { buffer } = adamProgram.memory;
    new DataView(buffer).setBigInt64(at + 8, BigInt(numbers.length), true);
    new Numbers(buffer, at + 16, numbers.length).set(numbers);
  }
  return BigInt(at);
}

// What JavaScript threw raised in the program, which called it (`from`: where, when it was
// waited for since)
function adamRaise(error, from = null) {
  // the program's own, on its way, and what ends it
  if (error instanceof WebAssembly.Exception || error instanceof AdamExit || adamTrap !== null) throw error;
  // arguments pushed for the call that threw are no later one's
  adamPushed = [];
  let text = String(error);
  if (error instanceof Error && error.message !== "") text = error.message;
  adamFrom = from;
  try {
    // a raise a callback let out keeps its code
    adamProgram.RuntimeHostRaise(Number(adamString("", text)), error?.adamCode ?? 1);
  } finally {
    adamFrom = null;
  }
}

// The arguments of the call of JavaScript's that comes next
let adamPushed = [];
// What a program is given before its first line: each a job (Adam.Wasm.Glue), told how far the
// program's addresses moved
const adamGivens = [];
// Where the JSObjects given that way are
const adamPlaces = [];

// The number of `value` in the program's list; 0 for null and undefined
function adamHold(value) {
  if (value === undefined || value === null) return 0;
  const { held, spare } = adamLife;
  const at = spare.length > 0 ? spare.pop() : held.length;
  held[at] = value;
  return at + 1;
}

// The value of the number `place`
const adamValue = (place) => place === 0 ? null : adamLife.held[place - 1];

// Whether nothing of the program is called any more
const adamDone = () => adamGone || adamLife.ending !== null;
// A wait begun when adamLife.ending was `before` is over: one a callback ended the program in
// never goes on
const adamStays = (before) => adamLife.ending === before ? undefined : new Promise(() => {});

// The value of the JSObject at the address `at`: its hold's block, the value's number 24 in
function adamObject(at) {
  const view = new DataView(adamProgram.memory.buffer);
  const hold = Number(view.getBigInt64(Number(at), true));
  return hold === 0 ? null : adamValue(view.getFloat64(hold + 24, true));
}

// The same of one that is asked for its `name`: an empty one has none (System.JS's
// ADAM_JS_EXC_NIL)
function adamSelf(at, name) {
  const value = adamObject(at);
  if (value === null) throw Object.assign(new TypeError(`an empty JSObject has no '${name}'`), { adamCode: 3 });
  return value;
}

// `value` as the JSObject at the address `at`, where there is none yet; `at`
function adamGive(at, value) {
  const place = Number(at);
  new DataView(adamProgram.memory.buffer).setBigInt64(place, 0n, true);
  const held = adamHold(value);
  if (held !== 0) adamProgram.JSHostGive(held, place);
  return at;
}

// `value`, what a script exports, as the variable whose cell is at `at`: the variable's address,
// then the variable
function adamGiveVariable(at, value) {
  new DataView(adamProgram.memory.buffer).setBigInt64(at, BigInt(at + 8), true);
  adamGive(at + 8, value);
  adamPlaces.push(at + 8);
}

// The arguments pushed so far, taken
function adamTake() {
  const values = adamPushed;
  adamPushed = [];
  return values;
}

// The values of a `...`, each as what it is: the program takes its pack, which is at `at`, apart
function adamPack(at) {
  adamPushed = [];
  adamProgram.JSHostPack(Number(at));
  return adamTake();
}

// A closure with a value JavaScript has none for
function adamNoCrossing() {
  return adamRaise(new TypeError(
    "a closure given to JavaScript takes and gives numbers, bool, string and JSObject: one of its values is none of them"));
}

// What `job` gives; what it throws is raised in the program. A callback it ran may have ended the
// program, and JavaScript may have gone on over that (an event's does): the program does not
function adamTry(job) {
  const before = adamLife.ending;
  let value;
  try {
    value = job();
  } catch (error) {
    if (adamLife.ending !== before) throw adamLife.ending;
    return adamRaise(error);
  }
  if (adamLife.ending !== before) throw adamLife.ending;
  return value;
}

// The functions JavaScript has of the program's closures, by the address of the closure's block
const adamBacks = new Map();
// One JavaScript has no more use for: the program's closure let go of, unless it has it anew
const adamUnused = new FinalizationRegistry((block) => {
  if (adamDone()) return;
  if (adamBacks.get(block)?.deref() === undefined) adamBacks.delete(block);
  const mark = adamProgram.PlatformHostIn();
  const before = [adamLife.mayWait, adamLife.called];
  adamLife.mayWait = false;
  adamLife.called = null;
  try {
    adamProgram.JSHostLetGo(block);
  } finally {
    [adamLife.mayWait, adamLife.called] = before;
    adamProgram.PlatformHostBack(mark);
  }
});

// What the letter of a callback's value takes (Adam.Compiler.Crossing)
function adamTaken(letter, who, value) {
  switch (letter) {
    case "a": return adamInteger(who, value, -128, 127);
    case "A": return adamInteger(who, value, 0, 255);
    case "h": return adamInteger(who, value, -32768, 32767);
    case "H": return adamInteger(who, value, 0, 65535);
    case "i": return adamInteger(who, value, -2147483648, 2147483647);
    case "I": return adamInteger(who, value, 0, 4294967295);
    case "l": return adamLong(who, value, -9223372036854775808n, 9223372036854775807n);
    case "L": case "p": return adamLong(who, value, 0n, 18446744073709551615n);
    case "b": return adamBool(who, value) ? 1 : 0;
    default: return adamFloat(who, value);
  }
}

// What a callback's result of that letter is in JavaScript
function adamGave(letter, value) {
  switch (letter) {
    case "I": return value >>> 0;
    case "L": return BigInt.asUintN(64, value);
    case "b": return value !== 0;
    case "p": return adamAddress(value);
    default: return value;
  }
}

// The function of the closure whose block is at `block`; `crossing` says how its values cross,
// "(&so)b". It runs at once, on the program's stack below where the program is: what it leaves
// of that stack and of the guards is put back, whatever ends it. It cannot wait
function adamBack(block, crossing) {
  const at = Number(block);
  if (at === 0) return null;
  const there = adamBacks.get(at)?.deref();
  if (there !== undefined) return there;
  const [takes, gives] = crossing.slice(1).split(")");
  const letters = takes.match(/&?./g) ?? [];
  // the places its texts and objects are passed in, and its result's when that is an object
  const room = letters.filter((letter) => letter === "o" || letter[0] === "&").length + (gives === "o" ? 1 : 0);
  const back = function (...values) {
    if (adamDone()) throw new Error("the Adam code this function is of has ended");
    const mark = adamProgram.PlatformHostIn();
    const before = [adamLife.mayWait, adamLife.called, adamLife.self, adamLife.refuse];
    adamLife.mayWait = false;
    adamLife.called = null;
    adamLife.self = this;
    adamLife.refuse = adamRaise;
    const texts = [];
    const objects = [];
    // the places first, right below the program; the callback's stack below them
    const below = mark - mark % 2 - Math.ceil(room / 2) * 16;
    try {
      let place = below;
      adamProgram.PlatformHostBack(below);
      let result = 0;
      const given = [block];
      if (gives === "o") {
        result = place;
        new DataView(adamProgram.memory.buffer).setBigInt64(place, 0n, true);
        objects.push(place);
        given.unshift(BigInt(place));
        place += 8;
      }
      letters.forEach((letter, index) => {
        const who = `parameter ${index + 1} of a callback is`;
        if (letter === "o") {
          adamGive(place, values[index]);
          objects.push(place);
          given.push(BigInt(place));
          place += 8;
          return;
        }
        const passed = letter[letter.length - 1];
        let value;
        if (passed === "s") {
          value = adamString(who, values[index]);
          if (value !== 0n) texts.push(Number(value));
        } else {
          value = adamTaken(passed, who, values[index]);
        }
        if (letter[0] !== "&") {
          given.push(value);
          return;
        }
        // (a text alone is passed that way)
        new DataView(adamProgram.memory.buffer).setBigInt64(place, value, true);
        given.push(BigInt(place));
        place += 8;
      });
      const code = new DataView(adamProgram.memory.buffer).getBigInt64(at + 24, true);
      const value = adamProgram.adam_calls.get(code)(...given);
      if (gives === "") return undefined;
      if (gives === "o") return adamObject(result);
      if (gives !== "s") return adamGave(gives, value);
      if (value !== 0n) texts.push(Number(value));
      return adamText(value);
    } catch (error) {
      if (error instanceof WebAssembly.Exception) {
        // below the places still: what lies in them is let go of after this
        adamProgram.PlatformHostBack(below);
        const words = adamWordsOf(() => adamProgram.RuntimeHostCaught(mark - mark % 2));
        const text = adamText(words.value);
        adamProgram.RuntimeHostFree(words.value);
        throw Object.assign(new Error(text), { adamCode: adamProgram.RuntimeHostCode() });
      }
      const ends = error instanceof AdamExit || error instanceof WebAssembly.RuntimeError ||
        error instanceof RangeError;
      if (ends && adamLife.finish !== null && adamLife.ending === null) {
        adamLife.ending = error;
        throw adamLife.finish(error) ?? error;
      }
      throw error;
    } finally {
      try {
        if (!adamDone()) {
          // the ends of what it was given may run any code of the program's: it cannot wait either
          for (const object of objects) adamProgram.JSHostTake(object);
          for (const text of texts) adamProgram.RuntimeHostFree(text);
        }
      } finally {
        // whatever such an end throws, the program is where it was
        [adamLife.mayWait, adamLife.called, adamLife.self, adamLife.refuse] = before;
        adamProgram.PlatformHostBack(mark);
      }
    }
  };
  adamProgram.JSHostKeep(at);
  adamBacks.set(at, new WeakRef(back));
  adamUnused.register(back, at);
  adamWatch();
  return back;
}

// What `job` gives, none of what the program says meanwhile shown (a raise's calls, in a debug
// build: whoever takes the raise says what it was)
let adamQuiet = false;
function adamWordsOf(job) {
  adamQuiet = true;
  try {
    return { value: job() };
  } finally {
    adamQuiet = false;
  }
}

// A raise of a callback nobody took ends the program with its report: what the page would only
// write to its console
let adamWatched = false;
function adamWatch() {
  if (adamWatched || !adamLife.watch || typeof globalThis.addEventListener !== "function") return;
  adamWatched = true;
  const taken = (event, error) => {
    if (adamDone()) {
      if (error instanceof AdamExit || error === adamLife.ending) event.preventDefault();
      return;
    }
    if (error?.adamCode === undefined) return;
    event.preventDefault();
    adamLife.ending = error;
    WebAssembly.promising(adamProgram.RuntimeHostLast)(Number(adamString("", error.message)), error.adamCode)
      .then(() => adamLife.finish(new AdamExit(1)), adamLife.finish);
  };
  globalThis.addEventListener("error", (event) => taken(event, event.error));
  globalThis.addEventListener("unhandledrejection", (event) => taken(event, event.reason));
}

// The text of `module`'s section `name`, line by line; none when it has no such section
function adamLines(module, name) {
  const text = WebAssembly.Module.customSections(module, name)[0];
  return text === undefined ? [] : adamDecoder.decode(text).split("\n");
}

// A closure as a plain routine (System.Runtime, CCallback): JavaScript cannot make one, so it is a
// module of a few bytes that puts `data` where the routine at the place `code` of the function
// table looks for it and goes on there. The linker says of each such routine what it takes and
// gives ("adam_thunks", a line each: "5 il>d"); one module serves all of a kind
const adamThunkModules = new Map();
const adamThunkSpare = [];
function adamThunkModule(kind) {
  if (adamThunkModules.has(kind)) return adamThunkModules.get(kind);
  const types = { i: 0x7f, l: 0x7e, f: 0x7d, d: 0x7c, v: 0x7b };
  const count = (value) => value < 128 ? [value] : [(value & 127) | 128, ...count(value >>> 7)];
  const list = (items) => [...count(items.length), ...items.flat()];
  const part = (id, items) => { const body = list(items); return [id, ...count(body.length), ...body]; };
  const name = (letter) => [1, letter.charCodeAt(0)];
  const [takes, gives] = kind.split(">").map((letters) => [...letters].map((letter) => types[letter]));
  const body = [0, 0x23, 1, 0x24, 0, ...takes.flatMap((type, index) => [0x20, ...count(index)]), 0x12, 0, 0x0b];
  const module = new WebAssembly.Module(new Uint8Array([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0,
    ...part(1, [[0x60, ...list(takes), ...list(gives)]]),
    // the routine, the global it reads the data from, the data
    ...part(2, [[...name("a"), ...name("r"), 0, 0], [...name("a"), ...name("g"), 3, 0x7e, 1],
      [...name("a"), ...name("d"), 3, 0x7e, 0]]),
    ...part(3, [0]),
    ...part(7, [[...name("t"), 0, 1]]),
    ...part(10, [list(body)])]));
  adamThunkModules.set(kind, module);
  return module;
}
// Its place in the function table
function adamThunk(data, code) {
  const table = adamProgram.adam_calls;
  const own = String(code - adamLinked.first) + " ";
  const line = adamLines(adamLinked.module, "adam_thunks").find((each) => each.startsWith(own));
  const { exports } = new WebAssembly.Instance(adamThunkModule(line.slice(own.length)), { a: {
    r: table.get(BigInt(code)),
    g: adamProgram.adam_chain,
    d: new WebAssembly.Global({ value: "i64" }, BigInt(data)),
  } });
  if (adamThunkSpare.length === 0) return Number(table.grow(1n, exports.t));
  const place = adamThunkSpare.pop();
  table.set(BigInt(place), exports.t);
  return place;
}

// What the linker says a module needs of dlls (Adam.Wasm.Linker, "adam_dlls"), one dll a line:
// for each of its routines the place kept for it in the function table, for each of its
// variables where in memory its address goes
function adamNeeds(module) {
  return adamLines(module, "adam_dlls").map((line) => {
    const [dll, ...items] = line.split("\t");
    const entries = items.map((item) => {
      const [kind, at, name] = item.split(" ");
      return { variable: kind === "v", at: Number(at), name };
    });
    return { stem: dll.split(/[\\/]/).pop(), entries };
  });
}

// The dlls in the memory of the program whose host's `imports` and `shell` these are. Each is
// there once, however many ask for it, and is held by each that does
function adamShelf(imports, shell) {
  // By handle - 1 (null: let go of); the places those let go of left; those that began, in order
  const items = [];
  const spare = [];
  const began = [];
  // One lot is put in memory at a time
  let turn = Promise.resolve();
  // The program's own globals (its stack, its guards) as they were before it began
  let kept = [];

  // The dll `stem` held once more, put in memory with all it needs when it is not there yet;
  // null when a file is not. What came goes into `lot`: made as they come, order so that each
  // is after what it needs, held those that were there, lacks what is wrong
  async function bring(stem, lot) {
    const there = items.find((item) => item !== null && item.stem === stem);
    if (there !== undefined) {
      there.holds++;
      lot.held.push(there);
      return there;
    }
    const script = new URL(encodeURI(stem.replaceAll("\\", "/")) + ".shared.js", shell.base);
    let join = null;
    if (script.href.startsWith(new URL(".", shell.base).href)) {
      try {
        join = (await import(script.href)).adamJoin;
      } catch {
        // not there: said below
      }
    }
    if (join === null) {
      lot.lacks = `${stem}.wasm is not beside the program (${stem}.shared.js cannot be loaded)`;
      return null;
    }
    adamImage = shell.args[0].split(/[\\/]/).pop().replace(/\.wasm$/i, "") + ".wasm";
    const item = { stem, holds: 1, needs: [], ...await join({ program: adamProgram, imports, shell, spare, life: adamLife }) };
    items.push(item);
    lot.made.push(item);
    // it is on the shelf already: two dlls may need each other
    const needs = await fill(adamNeeds(item.module), item.at, item.first, lot);
    if (needs === null) return null;
    item.needs = needs;
    lot.order.push(item);
    return item;
  }

  // Each of `needs` brought and its places filled: a routine's in the table, `first` more than
  // listed, a variable's address in memory, `at` more. The dlls; null when one is not there
  async function fill(needs, at, first, lot) {
    const got = [];
    for (const { stem, entries } of needs) {
      const item = await bring(stem, lot);
      if (item === null) return null;
      got.push(item);
      for (const entry of entries) {
        const found = item.exported(entry.name);
        if (found === undefined || (found instanceof WebAssembly.Global) !== entry.variable) {
          lot.lacks = `${stem}.wasm has no '${entry.name}': it is not the one the program was built with`;
          return null;
        }
        if (entry.variable) {
          const view = new DataView(adamProgram.memory.buffer, at + entry.at, 8);
          view.setBigInt64(0, view.getBigInt64(0, true) + found.value, true);
        } else {
          adamProgram.adam_table.set(BigInt(first + entry.at), found);
        }
      }
    }
    return got;
  }

  // What `job()` brings into `lot`, begun once all of it is in memory; nothing is left of it
  // when the job gives null
  async function take(lot, job) {
    const run = turn.then(async () => {
      let brought = null;
      try {
        brought = await job();
      } finally {
        if (brought === null) {
          for (const item of lot.held) item.holds--;
          for (const item of lot.made) {
            items[items.indexOf(item)] = null;
            spare.push(item.place);
          }
        }
      }
      return brought;
    });
    turn = run.catch(() => {});
    const brought = await run;
    if (brought !== null) {
      for (const item of lot.order) {
        began.push(item);
        await item.start();
      }
    }
    return brought;
  }

  async function letGo(item) {
    item.holds--;
    if (item.holds > 0) return;
    items[items.indexOf(item)] = null;
    if (began.includes(item)) {
      began.splice(began.indexOf(item), 1);
      await item.stop();
    }
    spare.push(item.place);
    for (const other of item.needs) await letGo(other);
  }

  // Where the program left its globals when it stopped is no place to go on from
  function reset() {
    for (const [name, value] of kept) adamProgram[name].value = value;
  }

  async function endAll() {
    reset();
    while (began.length > 0) await began.pop().stop();
    // their last text is held back by the program, which writes no more of its own
    adamProgram.PlatformFlush();
  }

  const lotOf = () => ({ made: [], order: [], held: [], lacks: "" });
  return {
    // Its handle; 0 when it is not there
    async open(stem) {
      const lot = lotOf();
      const item = await take(lot, () => bring(stem, lot));
      return item === null ? 0 : items.indexOf(item) + 1;
    },
    find: (handle, name) => items[handle - 1].find(name),
    // The same of a dll that is there, by its name; 0 when it is not
    loaded(stem, name) {
      const item = items.find((each) => each !== null && each.stem === stem);
      return item === undefined ? 0 : item.find(name);
    },
    close: (handle) => letGo(items[handle - 1]),
    // The dlls the program `module` cannot do without, before its first line: what is wrong, ""
    // when nothing is
    async start(module) {
      kept = Object.keys(adamProgram).filter((name) => name.startsWith("adam_global"))
        .map((name) => [name, adamProgram[name].value]);
      const lot = lotOf();
      await take(lot, () => fill(adamNeeds(module), 0, 0, lot));
      return lot.lacks;
    },
    reset,
    // The end of all that are there, the last one begun first: a promise, null when there is none
    end: () => began.length > 0 ? endAll() : null,
    endNow() {
      while (began.length > 0) began.pop().stopNow();
      adamProgram.PlatformFlush();
    },
  };
}

export function adamHost(shell) {
  // What ends run(); by stack, what goes on with it
  let finish = null;
  const waiting = new Map();

  // The memory moves as it grows: never kept across a call
  const bytesAt = (at, count) => new Uint8Array(adamProgram.memory.buffer, at, count);
  const textAt = (at, count) => adamDecoder.decode(bytesAt(at, count).slice());
  // The bytes put at `at` when they fit in `room`; how many there are
  const put = (bytes, at, room) => {
    if (bytes.length > 0 && bytes.length <= room) bytesAt(at, bytes.length).set(bytes);
    return bytes.length;
  };
  const argBytes = () => adamEncoder.encode(shell.args.map((arg) => arg + "\0").join(""));
  const turns = (routine) => new WebAssembly.Suspending(shell.waited ? shell.waited(routine) : routine);
  // What the program printed is seen while it waits. One a callback ended meanwhile stays there
  const waits = (routine) => turns(async (...values) => {
    const before = adamLife.ending;
    adamProgram.PlatformFlush();
    const value = await routine(...values);
    await adamStays(before);
    return value;
  });
  // (a name no property has: what of the script goes with the files is found by it)
  const programFiles = () => adamLife.files ??= adamDisk(shell);
  // A job on a file: what cannot be done gives C's number for the reason, below 0
  const filed = (job) => waits(async (...values) => {
    try {
      return await job(...values) ?? 0;
    } catch (error) {
      if (error instanceof Error && error.code === undefined) throw error;
      return error instanceof Error ? -5 : -error.code;
    }
  });
  // An end of the program, whichever of its stacks it came from
  function ended(error) {
    if (finish === null) {
      if (adamFail !== null) adamFail(error);
      return;
    }
    const done = finish;
    if (error instanceof AdamExit) {
      if (error.halts) {
        imports["host_library_halt"](error.code);
        return;
      }
      finish = null;
      adamGone = true;
      // its dlls end after it, unless it is in no state to go on
      const end = imports["host_library_end"];
      const ending = end !== undefined && adamTrap === null ? end() : null;
      if (ending === null) {
        done(error.code);
        return;
      }
      ending.then(() => done(error.code), (last) => {
        if (last instanceof AdamExit) {
          done(last.code);
          return;
        }
        shell.write(2, adamEncoder.encode(String((last && last.stack) || last) + "\n"));
        done(1);
      });
      return;
    }
    if (adamTrap === null && (error instanceof WebAssembly.RuntimeError || error instanceof RangeError)) {
      // the program reports it itself, with its own lines
      adamTrap = error;
      try {
        adamProgram.PlatformHostTrap(faultKind(error));
      } catch (again) {
        if (again instanceof AdamExit) {
          ended(again);
          return;
        }
      }
    }
    finish = null;
    if (adamLife.ending === null) adamLife.ending = error;
    shell.write(2, adamEncoder.encode(String((error && error.stack) || error) + "\n"));
    done(1);
  }

  // A routine of the program begun on a stack of its own, which may wait
  function begin(routine, ...args) {
    WebAssembly.promising(routine)(...args).then(() => ended(new AdamExit(0)), ended);
  }

  const imports = { // pieces
    // process
    host_args_size: () => argBytes().length,
    host_args: (at) => { const bytes = argBytes(); put(bytes, at, bytes.length); },
    host_write: (file, at, count) => shell.write(file, bytesAt(at, count)),
    host_terminal: (file) => shell.terminal(file),
    host_columns: () => shell.columns(),
    host_rows: () => shell.rows(),
    host_read: waits(async (at, room) => put(await shell.read(room), at, room)),
    host_input_ready: waits(async (milliseconds) => (await shell.inputReady(milliseconds)) ? 1 : 0),
    host_keys: (on) => shell.keys(on !== 0) ? 1 : 0,
    host_key: waits(async (at, room) => put(await shell.key(room), at, room)),
    host_key_ready: () => shell.keyReady() ? 1 : 0,
    host_keys_drop: () => shell.dropKeys(),
    host_env_get: (name, nameBytes, at, room) => {
      const value = shell.env[textAt(name, nameBytes)];
      return value === undefined ? -1 : put(adamEncoder.encode(value), at, room);
    },
    host_env_set: (name, nameBytes, value, valueBytes) => {
      shell.env[textAt(name, nameBytes)] = textAt(value, valueBytes);
      return 1;
    },
    host_env_unset: (name, nameBytes) => delete shell.env[textAt(name, nameBytes)] ? 1 : 0,
    host_random: (at, count) => {
      const bytes = new Uint8Array(count);
      if (!shell.random(bytes)) return 0;
      put(bytes, at, count);
      return 1;
    },
    host_system: (at, room) => put(adamEncoder.encode(shell.system()), at, room),
    host_processors: () => shell.processors(),
    host_memory: () => shell.memory(),
    host_exit: (code) => { throw new AdamExit(code); },
    host_halt: (code) => { throw new AdamExit(code, true); },
    host_last: (at, count) => { if (!adamQuiet) shell.write(2, bytesAt(at, count)); },
    // asked before each wait of a dll's: a call that may not wait is told in the program
    host_wait: () => {
      const { called } = adamLife;
      if (!adamLife.mayWait) {
        (adamLife.refuse ?? adamRaise)(new Error(called === null ?
          "a routine JavaScript called cannot wait: let it say what is to be done, and wait in the program's own loop" :
          `${called} has to wait: call it as await ${called}Async(..)`));
      }
      adamLife.paused = called;
    },

    // dlls: a handle is a number from 1. Only one that was shipped with the program is loaded.
    // The last four are for who runs the program, which imports none of them
    host_library_open: waits((at, count) =>
      dlls.open(textAt(at, count).replace(/^[\\/]+/, "").replace(/\.wasm$/i, ""))),
    host_library_find: (handle, at, count) => dlls.find(handle, textAt(at, count)),
    host_library_close: waits((handle) => dlls.close(handle)),
    host_library_loaded: (library, libraryBytes, at, count) =>
      dlls.loaded(textAt(library, libraryBytes).replace(/\.wasm$/i, ""), textAt(at, count)),
    host_library_start: (module) => dlls.start(module),
    host_library_end: () => dlls.end(),
    host_library_end_now: () => dlls.endNow(),
    // the program ended by a dll of its own: its own end, on a stack with nothing on it
    host_library_halt: (code) => {
      dlls.reset();
      begin(adamProgram.PlatformHostHalt, code);
    },

    // files (adam_disk.js). A result that is no number is kept: its bytes are counted, then taken
    host_file_full: (path, pathBytes, from, fromBytes) =>
      programFiles().keep(programFiles().full(textAt(path, pathBytes), textAt(from, fromBytes))),
    host_file_program: () => programFiles().keep(programFiles().program()),
    host_file_kept: (at, room) => put(programFiles().kept(), at, room),
    host_file_open: filed((path, pathBytes, mode) => programFiles().open(textAt(path, pathBytes), mode)),
    host_file_close: (file) => programFiles().close(file),
    host_file_read: filed(async (file, at, room) => put(await programFiles().read(file, room), at, room)),
    host_file_write: filed((file, at, count) => programFiles().write(file, bytesAt(at, count))),
    host_file_size: filed((file) => programFiles().size(file)),
    host_file_resize: filed((file, size) => programFiles().resize(file, size)),
    host_file_place: (file, at) => programFiles().place(file, at),
    host_file_kind: filed((path, pathBytes) => programFiles().kind(textAt(path, pathBytes))),
    host_file_time: filed((path, pathBytes) => programFiles().time(textAt(path, pathBytes))),
    // year to second as the computer's clock showed them, six int32 at `at`
    host_file_date: filed(async (path, pathBytes, at) => {
      const day = new Date(await programFiles().time(textAt(path, pathBytes)));
      new Int32Array(adamProgram.memory.buffer, at, 6).set([day.getFullYear(), day.getMonth() + 1, day.getDate(),
        day.getHours(), day.getMinutes(), day.getSeconds()]);
    }),
    // which: 0 every name, 1 the files', 2 the folders'
    host_file_list: filed(async (path, pathBytes, which) =>
      programFiles().keepAll(await programFiles().list(textAt(path, pathBytes), ["", "file", "directory"][which]))),
    host_file_folder: filed((path, pathBytes) => programFiles().folder(textAt(path, pathBytes))),
    host_file_remove: filed((path, pathBytes, folder, all) => programFiles().remove(textAt(path, pathBytes), folder !== 0, all !== 0)),
    host_file_move: filed((path, pathBytes, to, toBytes, over, folder) =>
      programFiles().move(textAt(path, pathBytes), textAt(to, toBytes), over !== 0, folder !== 0)),
    host_file_copy: filed((path, pathBytes, to, toBytes, over) =>
      programFiles().copy(textAt(path, pathBytes), textAt(to, toBytes), over !== 0)),
    host_file_sync: filed((path, pathBytes) => programFiles().sync(textAt(path, pathBytes))),
    host_file_go: filed((path, pathBytes) => programFiles().go(textAt(path, pathBytes))),
    host_file_lock_open: filed((path, pathBytes) => programFiles().lockOpen(textAt(path, pathBytes))),
    host_file_lock: filed((lock, alone) => programFiles().lockTry(lock, alone !== 0)),
    host_file_lock_end: (lock) => programFiles().lockEnd(lock),
    host_file_pick: filed(async (kinds, kindsBytes, many) =>
      programFiles().keepAll(await programFiles().pick(textAt(kinds, kindsBytes), many !== 0))),
    host_file_give: filed((path, pathBytes, name, nameBytes) => programFiles().give(textAt(path, pathBytes), textAt(name, nameBytes))),
    // the number the page's other scripts reach these files by (web_window.js, fileOf)
    host_file_shown: () => {
      const shown = globalThis[Symbol.for("adam.files")] ??= [];
      if (!shown.includes(programFiles())) shown.push(programFiles());
      return shown.indexOf(programFiles());
    },

    // time
    host_clock: () => Date.now(),
    host_ticks: () => performance.now(),
    host_zone: (seconds) => Math.round(new Date(seconds * 1000).getTimezoneOffset() * -60) || 0,
    host_sleep: waits((milliseconds) => new Promise((wake) => setTimeout(wake, milliseconds))),

    // fault
    host_frames: (skip, count, at) => {
      let calls = skip >= 0 ? adamCallsNow(skip + count + 8) : adamCallsOf(adamTrap);
      if (adamFrom !== null) {
        // an error that was waited for has the calls it was begun from behind it, which some
        // engines name themselves
        const before = adamCallsOf(adamFrom);
        if (before.length > 0 && !calls.includes(before[0])) calls = calls.concat(before);
      }
      calls = calls.slice(Math.max(skip, 0), Math.max(skip, 0) + count);
      const words = new DataView(adamProgram.memory.buffer, at, count * 8);
      calls.forEach((call, index) => words.setBigUint64(index * 8, BigInt(call), true));
      return calls.length;
    },

    // stack: the one that switches waits until something switches back to it; the other goes on
    // once it does
    host_stack_switch: turns((from, to) => new Promise((resume) => {
      waiting.set(from, resume);
      const other = waiting.get(to);
      waiting.delete(to);
      queueMicrotask(other !== undefined ? other : () => begin(adamProgram.PlatformHostStack, to));
    })),
    host_stack_drop: (stack) => { waiting.delete(stack); },

    // closures as plain routines (CCallback)
    host_thunk: adamThunk,
    host_thunk_free: (place) => {
      adamProgram.adam_calls.set(BigInt(place), null);
      adamThunkSpare.push(place);
    },

    // JavaScript's values (System.JS)
    host_js_global: (at, count) => adamTry(() => adamHold(globalThis[textAt(at, count)])),
    host_js_this: () => adamHold(adamLife.self),
    host_js_get: (value, at, count) => adamTry(() => adamHold(adamValue(value)[textAt(at, count)])),
    host_js_item: (value, index) => adamTry(() => adamHold(adamValue(value)[index])),
    host_js_set: (value, at, count) => adamTry(() => { adamValue(value)[textAt(at, count)] = adamTake()[0]; }),
    host_js_call: (value, at, count) => adamTry(() => {
      const object = adamValue(value);
      const name = textAt(at, count);
      const values = adamTake();
      if (typeof object[name] !== "function") {
        throw new TypeError(object[name] === undefined ? `there is no '${name}' to call` : `'${name}' is no routine`);
      }
      return adamHold(Reflect.apply(object[name], object, values));
    }),
    host_js_new: (value) => adamTry(() => adamHold(Reflect.construct(adamValue(value), adamTake()))),
    // what a promise came to; a value that is none is itself. What refused it is raised
    host_js_wait: waits(async (value) => {
      const from = new Error();
      try {
        return adamHold(await adamValue(value));
      } catch (error) {
        return adamRaise(error, from);
      }
    }),
    // whether it is of the class of that name ("WebAssembly.Module" one in another object); 1 too
    // when the page has no such class to ask. "Object" is every object, one of no class as well
    host_js_is: (value, at, count) => {
      const name = textAt(at, count);
      const held = adamValue(value);
      if (name === "Object") return (typeof held === "object" && held !== null) || typeof held === "function" ? 1 : 0;
      let wanted = globalThis;
      for (const part of name.split(".")) wanted = wanted?.[part];
      return typeof wanted !== "function" || held instanceof wanted ? 1 : 0;
    },
    host_js_drop: (value) => {
      adamLife.held[value - 1] = undefined;
      adamLife.spare.push(value - 1);
    },
    // the program's units end: what it was given before its first line is let go of
    host_js_end: () => {
      adamGone = true;
      while (adamPlaces.length > 0) adamProgram.JSHostTake(adamPlaces.pop());
    },
    host_js_kind: (value) =>
      ["", "boolean", "number", "bigint", "string"].indexOf(typeof adamValue(value)) & 7,
    host_js_number: (value) => Number(adamValue(value)),
    host_js_long: (value) => BigInt.asIntN(64, adamValue(value)),
    host_js_text: (value) => Number(adamString("", adamValue(value))),
    // `kind`: 0 signed, 1 unsigned, 2 a float; `size`: the bytes of one of its numbers
    host_js_numbers: (value, kind, size) => adamTry(() => {
      const kinds = [[Int8Array, Int16Array, Int32Array, BigInt64Array],
        [Uint8Array, Uint16Array, Uint32Array, BigUint64Array], [null, null, Float32Array, Float64Array]];
      try {
        return Number(adamNumbers("the JSObject holds", adamValue(value), kinds[kind][Math.log2(size)]));
      } catch (error) {
        // (System.JS's ADAM_JS_EXC_TYPE)
        throw error instanceof TypeError ? Object.assign(error, { adamCode: 13 }) : error;
      }
    }),
    host_js_push: (value) => { adamPushed.push(adamValue(value)); },
    host_js_push_bool: (value) => { adamPushed.push(value !== 0); },
    host_js_push_number: (value) => { adamPushed.push(value); },
    host_js_push_long: (value) => { adamPushed.push(value); },
    host_js_push_ulong: (value) => { adamPushed.push(BigInt.asUintN(64, value)); },
    host_js_push_text: (at, count) => { adamPushed.push(count === 0 ? "" : textAt(at, count)); },
    // `facts`: the length of the text that says how its values cross, its characters, 8 bytes each
    host_js_push_closure: (block, facts) => {
      const { buffer } = adamProgram.memory;
      const count = Number(new DataView(buffer).getBigInt64(facts, true));
      const crossing = String.fromCharCode(...Array.from(new BigInt64Array(buffer, facts + 8, count), Number));
      adamPushed.push(crossing.includes("x") ? adamNoCrossing() : adamBack(BigInt(block), crossing));
    },

    // math
    host_sin: Math.sin,
    host_cos: Math.cos,
    host_tan: Math.tan,
    host_atan: Math.atan,
    host_atan2: Math.atan2,
    host_exp: Math.exp,
    host_log: Math.log,
    host_log2: Math.log2,
    host_log10: Math.log10,
    host_pow: Math.pow,
    host_rest: (value, by) => value % by,
  };

  const dlls = adamShelf(imports, shell);

  return {
    imports: { adam_host: imports },
    // The program `instance`, made of `module`, run from its entry once its dlls are there: a
    // promise of its exit code
    run(instance, module) {
      adamProgram = instance.exports;
      if (!(Error.stackTraceLimit >= TRACE_CALLS)) Error.stackTraceLimit = TRACE_CALLS;
      adamLinked.module = module;
      adamLife.mayWait = true;
      adamLife.finish = ended;
      adamLife.watch = true;
      for (const give of adamGivens) give(0);
      return new Promise((resolve) => {
        finish = resolve;
        const start = imports["host_library_start"];
        if (start === undefined) {
          begin(adamProgram.__adam_entry);
          return;
        }
        start(module).then((lacks) => {
          if (lacks === "") {
            begin(adamProgram.__adam_entry);
            return;
          }
          shell.write(2, adamEncoder.encode(lacks + "\n"));
          ended(new AdamExit(1));
        }, ended);
      });
    },
  };
}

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

const adamEncoder = new TextEncoder();
const adamDecoder = new TextDecoder();
// The running program's exports; the call an async routine was begun from, while its error is
// raised
let adamProgram = null;
let adamFrom = null;
// The trap being reported
let adamTrap = null;
// A dll's: whether the call it is in may wait, the routine called, the one that is waiting now;
// what takes the error of a stack of its own
let adamMayWait = false;
let adamCalled = "";
let adamPaused = null;
let adamFail = null;
// In a program with dlls in its memory: the file whose calls are its own
let adamImage = null;

// Thrown to leave the program from inside it: its code is where run() ends
class AdamExit {
  constructor(code) { this.code = code; }
}

// The calls of a stack trace that are the program's: the place each has in the module's bytes
const WASM_CALL = /([^\s(]*?):?wasm-function\[\d+\]:0x([0-9a-f]+)/g;
// How many calls a trace holds while a program runs
const TRACE_CALLS = 64;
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

// An address
const adamAddress = (at) => Number(BigInt.asUintN(64, at));

// The error of a value that is not what its Adam heading says (`wanted`); `who` begins the
// sentence: "Beep gave", "Step's parameter 1 is"
function adamWrong(who, value, wanted) {
  if (value instanceof Promise) {
    return new TypeError(who.endsWith(" gave") ?
      `${who} a promise: export it as an async function and the program waits for it` :
      `${who} a promise: await it first`);
  }
  const what = value === null ? "null" : typeof value === "string" ? "a string" : typeof value === "object" ||
    typeof value === "function" ? `a ${typeof value}` : `${typeof value === "bigint" ? "BigInt " : ""}${value}`;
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

// A string of the program made of `text`: its address
function adamString(name, text) {
  if (typeof text !== "string") throw adamWrong(name, text, "a string");
  const bytes = adamEncoder.encode(text);
  const at = adamProgram.RuntimeHostText(bytes.length);
  if (bytes.length > 0) new Uint8Array(adamProgram.memory.buffer, at + 16, bytes.length).set(bytes);
  return BigInt(at);
}

// What JavaScript threw raised in the program, which called it (`from`: where, when it was
// waited for since)
function adamRaise(error, from = null) {
  // the program's own, on its way
  if (error instanceof WebAssembly.Exception) throw error;
  let text = String(error);
  if (error instanceof Error && error.message !== "") text = error.message;
  adamFrom = from;
  try {
    adamProgram.RuntimeHostRaise(Number(adamString("", text)));
  } finally {
    adamFrom = null;
  }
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
  // What the program printed is seen while it waits
  const waits = (routine) => turns((...values) => {
    adamProgram.PlatformFlush();
    return routine(...values);
  });
  // The dlls in the program's memory, by handle - 1 (null: let go of), and the places the ones
  // let go of leave
  const libraries = [];
  const spare = [];

  // An end of the program, whichever of its stacks it came from
  function ended(error) {
    if (finish === null) {
      if (adamFail !== null) adamFail(error);
      return;
    }
    const done = finish;
    if (error instanceof AdamExit) {
      finish = null;
      done(error.code);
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
    host_last: (at, count) => shell.write(2, bytesAt(at, count)),
    // asked before each wait of a dll's: a call that may not wait is told in the program
    host_wait: () => {
      if (!adamMayWait) {
        adamRaise(new Error(`${adamCalled} has to wait: call it as await ${adamCalled}Async(..)`));
      }
      adamPaused = adamCalled;
    },

    // dlls: a handle is a number from 1. Only one that was shipped with the program is loaded
    host_library_open: waits(async (at, count) => {
      const stem = textAt(at, count).replace(/^[\\/]+/, "").replace(/\.wasm$/i, "");
      const open = libraries.findIndex((library) => library !== null && library.stem === stem);
      if (open >= 0) {
        libraries[open].holds++;
        return open + 1;
      }
      const script = new URL(encodeURI(stem.replaceAll("\\", "/")) + ".shared.js", shell.base);
      if (!script.href.startsWith(new URL(".", shell.base).href)) return 0;
      let join;
      try {
        join = (await import(script.href)).adamJoin;
      } catch {
        return 0;
      }
      adamImage = shell.args[0].split(/[\\/]/).pop().replace(/\.wasm$/i, "") + ".wasm";
      libraries.push(null);
      const handle = libraries.length;
      libraries[handle - 1] = { stem, holds: 1, ...await join({ program: adamProgram, imports, shell, spare }) };
      return handle;
    }),
    host_library_find: (handle, at, count) => libraries[handle - 1].find(textAt(at, count)),
    host_library_close: waits(async (handle) => {
      const library = libraries[handle - 1];
      library.holds--;
      if (library.holds > 0) return;
      await library.close();
      libraries[handle - 1] = null;
    }),

    // time
    host_clock: () => Date.now(),
    host_ticks: () => performance.now(),
    host_zone: (seconds) => Math.round(new Date(seconds * 1000).getTimezoneOffset() * -60) || 0,
    host_sleep: waits((milliseconds) => new Promise((wake) => setTimeout(wake, milliseconds))),

    // fault
    host_frames: (skip, count, at) => {
      let trace = adamTrap;
      if (skip >= 0) {
        const limit = Error.stackTraceLimit;
        Error.stackTraceLimit = skip + count + 8;
        trace = new Error();
        Error.stackTraceLimit = limit;
      }
      const callsOf = (error) => [...error.stack.matchAll(WASM_CALL)].filter((call) => adamImage === null ||
        decodeURIComponent(call[1].split("/").pop()).startsWith(adamImage));
      let calls = callsOf(trace);
      if (adamFrom !== null) {
        // an error that was waited for has the calls it was begun from behind it, which some
        // engines name themselves
        const before = callsOf(adamFrom);
        if (before.length > 0 && !calls.some((call) => call[2] === before[0][2])) calls = calls.concat(before);
      }
      calls = calls.slice(Math.max(skip, 0), Math.max(skip, 0) + count);
      const words = new DataView(adamProgram.memory.buffer, at, count * 8);
      calls.forEach((call, index) => words.setBigUint64(index * 8, BigInt("0x" + call[2]), true));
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

  return {
    imports: { adam_host: imports },
    // The instance's program run from its entry: a promise of its exit code
    run(instance) {
      adamProgram = instance.exports;
      if (!(Error.stackTraceLimit >= TRACE_CALLS)) Error.stackTraceLimit = TRACE_CALLS;
      return new Promise((resolve) => {
        finish = resolve;
        begin(adamProgram.__adam_entry);
      });
    },
  };
}

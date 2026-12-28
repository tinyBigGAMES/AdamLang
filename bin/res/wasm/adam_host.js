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
  Every number that crosses is a plain number, an address too: a program's
  memory ends far below 2^53.
*******************************************************************************/

// Thrown to leave the program from inside it: its code is where run() ends
class AdamExit {
  constructor(code) { this.code = code; }
}

// The calls of a stack trace that are the program's: the place each has in the module's bytes
const WASM_CALL = /wasm-function\[\d+\]:0x([0-9a-f]+)/g;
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

export function adamHost(shell) {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  // The program's exports; what ends run(); the trap being reported; by stack, what goes on
  // with it
  let program = null;
  let finish = null;
  let trap = null;
  const waiting = new Map();

  // The memory moves as it grows: never kept across a call
  const bytesAt = (at, count) => new Uint8Array(program.memory.buffer, at, count);
  const textAt = (at, count) => decoder.decode(bytesAt(at, count).slice());
  // The bytes put at `at` when they fit in `room`; how many there are
  const put = (bytes, at, room) => {
    if (bytes.length > 0 && bytes.length <= room) bytesAt(at, bytes.length).set(bytes);
    return bytes.length;
  };
  const argBytes = () => encoder.encode(shell.args.map((arg) => arg + "\0").join(""));
  const waits = (routine) => new WebAssembly.Suspending(routine);

  // An end of the program, whichever of its stacks it came from
  function ended(error) {
    if (finish === null) return;
    const done = finish;
    if (error instanceof AdamExit) {
      finish = null;
      done(error.code);
      return;
    }
    if (trap === null && (error instanceof WebAssembly.RuntimeError || error instanceof RangeError)) {
      // the program reports it itself, with its own lines
      trap = error;
      try {
        program.PlatformHostTrap(faultKind(error));
      } catch (again) {
        if (again instanceof AdamExit) {
          ended(again);
          return;
        }
      }
    }
    finish = null;
    shell.write(2, encoder.encode(String((error && error.stack) || error) + "\n"));
    done(1);
  }

  // A routine of the program begun on a stack of its own, which may wait
  function begin(routine, ...args) {
    WebAssembly.promising(routine)(...args).then(() => ended(new AdamExit(0)), ended);
  }

  const imports = {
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
      return value === undefined ? -1 : put(encoder.encode(value), at, room);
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
    host_system: (at, room) => put(encoder.encode(shell.system()), at, room),
    host_processors: () => shell.processors(),
    host_memory: () => shell.memory(),
    host_exit: (code) => { throw new AdamExit(code); },

    // time
    host_clock: () => Date.now(),
    host_ticks: () => performance.now(),
    host_zone: (seconds) => Math.round(new Date(seconds * 1000).getTimezoneOffset() * -60) || 0,
    host_sleep: waits((milliseconds) => new Promise((wake) => setTimeout(wake, milliseconds))),

    // fault
    host_frames: (skip, count, at) => {
      let trace = trap;
      if (skip >= 0) {
        const limit = Error.stackTraceLimit;
        Error.stackTraceLimit = skip + count + 8;
        trace = new Error();
        Error.stackTraceLimit = limit;
      }
      const calls = [...trace.stack.matchAll(WASM_CALL)].slice(Math.max(skip, 0), Math.max(skip, 0) + count);
      const words = new DataView(program.memory.buffer, at, count * 8);
      calls.forEach((call, index) => words.setBigUint64(index * 8, BigInt("0x" + call[1]), true));
      return calls.length;
    },

    // stack: the one that switches waits until something switches back to it; the other goes on
    // once it does
    host_stack_switch: waits((from, to) => new Promise((resume) => {
      waiting.set(from, resume);
      const other = waiting.get(to);
      waiting.delete(to);
      queueMicrotask(other !== undefined ? other : () => begin(program.PlatformHostStack, to));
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
      program = instance.exports;
      if (!(Error.stackTraceLimit >= TRACE_CALLS)) Error.stackTraceLimit = TRACE_CALLS;
      return new Promise((resolve) => {
        finish = resolve;
        begin(program.__adam_entry);
      });
    },
  };
}

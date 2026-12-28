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
  adam_node.js - A wasm64 program run in Node: its host's shell there

    <node> adam_node.js program.wasm argument ..
  Node's own, or an Electron started with ELECTRON_RUN_AS_NODE=1. The
  program's standard streams, arguments, environment and exit code are the
  process's.
*******************************************************************************/

import { readFileSync, writeSync } from "node:fs";
import { availableParallelism, totalmem } from "node:os";
import { adamHost, LONGEST_WAIT } from "./adam_host.js";

const ESCAPE = 0x1b;

// Standard input, begun when it is first asked for: what came and is not taken yet, whether it
// has ended, who waits for more
const input = { bytes: Buffer.alloc(0), begun: false, ended: false, wake: [] };

function inputCame() {
  const wake = input.wake;
  input.wake = [];
  for (const each of wake) each();
}

function inputBegin() {
  if (input.begun) return;
  input.begun = true;
  process.stdin.on("data", (bytes) => {
    input.bytes = Buffer.concat([input.bytes, bytes]);
    inputCame();
  });
  const ended = () => { input.ended = true; inputCame(); };
  process.stdin.on("end", ended);
  process.stdin.on("close", ended);
  process.stdin.on("error", ended);
}

// Whether something is there or the input has ended, waited for
function inputReady(milliseconds) {
  inputBegin();
  if (input.bytes.length > 0 || input.ended) return Promise.resolve(true);
  return new Promise((resolve) => {
    const limit = milliseconds < 0 ? LONGEST_WAIT : milliseconds;
    const timer = setTimeout(() => resolve(input.bytes.length > 0 || input.ended), limit);
    input.wake.push(() => { clearTimeout(timer); resolve(true); });
  });
}

function inputTake(count) {
  const taken = input.bytes.subarray(0, count);
  input.bytes = input.bytes.subarray(taken.length);
  return taken;
}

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

const streams = [process.stdin, process.stdout, process.stderr];

const shell = {
  args: process.argv.slice(2),
  env: process.env,
  write(file, bytes) {
    let at = 0;
    while (at < bytes.length) {
      try {
        at += writeSync(file, bytes, at);
      } catch (error) {
        // a full pipe is tried again; one nobody reads any more takes nothing
        if (error.code !== "EAGAIN") return;
      }
    }
  },
  terminal: (file) => streams[file].isTTY ? 2 : 0,
  columns: () => process.stdout.columns ?? 0,
  rows: () => process.stdout.rows ?? 0,
  async read(room) {
    await inputReady(-1);
    return inputTake(room);
  },
  inputReady,
  keys(on) {
    if (!process.stdin.isTTY) return false;
    process.stdin.setRawMode(on);
    inputBegin();
    return true;
  },
  keyReady: () => input.bytes.length > 0,
  dropKeys() { input.bytes = Buffer.alloc(0); },
  async key(room) {
    await inputReady(-1);
    if (input.bytes.length === 0) return input.bytes;
    return inputTake(Math.min(keyLength(input.bytes), room));
  },
  random(bytes) {
    // the source gives 64 KB a call
    for (let at = 0; at < bytes.length; at += 65536) crypto.getRandomValues(bytes.subarray(at, at + 65536));
    return true;
  },
  system: () => `Node ${process.versions.node} on ${process.platform}`,
  processors: () => availableParallelism(),
  memory: () => totalmem(),
};

const host = adamHost(shell);
const { instance } = await WebAssembly.instantiate(readFileSync(shell.args[0]), host.imports);
process.exit(await host.run(instance));

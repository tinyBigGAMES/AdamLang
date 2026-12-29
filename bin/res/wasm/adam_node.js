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
import { pathToFileURL } from "node:url";
import { adamHost, adamInput } from "./adam_host.js";

const input = adamInput((came, ended) => {
  process.stdin.on("data", came);
  process.stdin.on("end", ended);
  process.stdin.on("close", ended);
  process.stdin.on("error", ended);
});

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
  read: input.read,
  inputReady: input.ready,
  keys(on) {
    if (!process.stdin.isTTY) return false;
    process.stdin.setRawMode(on);
    input.begin();
    return true;
  },
  keyReady: input.keyReady,
  dropKeys: input.drop,
  key: input.key,
  random(bytes) {
    // the source gives 64 KB a call
    for (let at = 0; at < bytes.length; at += 65536) crypto.getRandomValues(bytes.subarray(at, at + 65536));
    return true;
  },
  system: () => `Node ${process.versions.node} on ${process.platform}`,
  processors: () => availableParallelism(),
  memory: () => totalmem(),
  base: pathToFileURL(process.argv[2]),
};

const host = adamHost(shell);
const { instance, module } = await WebAssembly.instantiate(readFileSync(shell.args[0]), host.imports);
process.exit(await host.run(instance, module));

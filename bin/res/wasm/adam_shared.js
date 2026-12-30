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
  adam_shared.js - A wasm64 dll put into the memory of an Adam program

  Written after adam_host.js and adam_files.js into <name>.shared.js, which
  the program's own script imports when the program needs the dll: before its
  first line when an `external` names it, else when it opens it
  (System.DynamicLibrary); adam_host.js, adamShelf. The dll beside it,
  <name>.shared.wasm, shares the program's memory, function table and stack,
  so an address or a routine value means the same on both sides. It was
  linked as if its data stood at 0; the numbers that say where its data and
  its routines are stand in a list of its own (Adam.Wasm.Linker, "adam_move"),
  and the place it is given is added to each before it is compiled.
*******************************************************************************/

import { adamHost } from "./adam_host.js";
import { SCRIPT, adamBytes, adamModule } from "./adam_files.js";
import { adamSameBuild, adamMapped, adamLibraries } from "./adam_libraries.js";

const NAME = decodeURIComponent(SCRIPT.pathname.split("/").pop()).replace(/\.shared\.js$/, "");
const PAGE = 65536;
// The list's first words: bytes of memory, places in the table, where the thread-local block is
const MOVE_HEAD = 12;
// What a number of the list is: 1 an address, 2 a place in the table; 16 more: a word of 8
// bytes, else a LEB128 number of 10
const MOVE_MEMORY = 1;
const MOVE_WORD = 16;
// The place the first routine has in a table as it was linked, the thread-local block's global
const FIRST_SLOT = 1;
const TLS_GLOBAL = "adam_global1";

// The list of the module `bytes`
function moveList(bytes) {
  let at = 8;
  const count = () => {
    let value = 0;
    for (let unit = 1; ; unit *= 128) {
      const byte = bytes[at++];
      value += (byte & 0x7f) * unit;
      if (byte < 0x80) return value;
    }
  };
  while (at < bytes.length) {
    const custom = bytes[at++] === 0;
    const size = count();
    const end = at + size;
    if (custom) {
      const length = count();
      if (adamDecoder.decode(bytes.subarray(at, at + length)) === "adam_move") {
        return new DataView(bytes.buffer, bytes.byteOffset + at + length, end - at - length);
      }
    }
    at = end;
  }
  throw new Error(`${NAME}.shared.wasm is no dll of this script's build`);
}

// Every number of `list` in the module `bytes` moved: an address by `memory`, a place by `table`
function moveNumbers(bytes, list, memory, table) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  for (let entry = MOVE_HEAD; entry < list.byteLength; entry += 8) {
    const at = list.getUint32(entry, true);
    const what = list.getUint32(entry + 4, true);
    const by = BigInt((what & 15) === MOVE_MEMORY ? memory : table);
    if (what >= MOVE_WORD) {
      view.setBigUint64(at, BigInt.asUintN(64, view.getBigUint64(at, true) + by), true);
      continue;
    }
    let value = 0n;
    for (let index = 9; index >= 0; index--) value = (value << 7n) | BigInt(bytes[at + index] & 0x7f);
    value = BigInt.asUintN(64, value + by);
    for (let index = 0; index < 10; index++) {
      bytes[at + index] = Number(value & 0x7fn) | (index < 9 ? 0x80 : 0);
      value >>= 7n;
    }
  }
}

// What a program does for the dlls in its memory: it ends, and it keeps the dlls. Whether a call
// may wait is asked of the dll's own host, which knows it of the program (adamLife)
const OWNERS = ["host_exit", "host_halt", "host_last", "host_library_open", "host_library_find", "host_library_close",
  "host_library_loaded"];

// The dll put into the program `owner` ({ program: its exports, imports: its host's, shell,
// spare: the places dlls it let go of left, life: its adamLife }), not begun yet: what it needs
// has to be there first (adamShelf). at and first: how far its addresses and its places in the
// table moved
export async function adamJoin(owner) {
  const { memory, adam_table: table } = owner.program;
  const bytes = await adamBytes(encodeURIComponent(NAME) + ".shared.wasm");
  const list = moveList(bytes);
  const pages = Math.ceil(list.getUint32(0, true) / PAGE);
  const slots = list.getUint32(4, true);
  let place = null;
  const left = owner.spare.findIndex((each) => each.pages >= pages && each.slots >= slots);
  if (left >= 0) {
    [place] = owner.spare.splice(left, 1);
    new Uint8Array(memory.buffer, place.at, place.pages * PAGE).fill(0);
  } else {
    place = { at: Number(memory.grow(BigInt(pages))) * PAGE, pages, first: Number(table.grow(BigInt(slots))), slots };
  }
  moveNumbers(bytes, list, place.at, place.first - FIRST_SLOT);

  const shared = { ...owner.program };
  shared[TLS_GLOBAL] = new WebAssembly.Global({ value: "i64", mutable: true },
    BigInt(place.at + list.getUint32(8, true)));
  adamLife = owner.life;
  const host = adamHost(owner.shell).imports.adam_host;
  for (const name of OWNERS) host[name] = owner.imports[name];
  adamImage = NAME + ".wasm";
  const module = await WebAssembly.compile(adamMapped(bytes, encodeURIComponent(NAME) + ".shared.wasm"));
  adamSameBuild(module, `${NAME}.shared`);
  const { exports } = await WebAssembly.instantiate(module,
    { adam_program: shared, adam_host: host, ...await adamLibraries(adamModule) });
  adamProgram = { ...exports, memory, PlatformFlush: owner.program.PlatformFlush };
  adamLinked = { module, first: place.first - FIRST_SLOT };
  for (const give of adamGivens) give(place.at);
  const enter = (event) => exports.__adam_dll_entry(0n, event, 0n);
  const entry = "promising" in WebAssembly ?
    (event) => WebAssembly.promising(exports.__adam_dll_entry)(0n, event, 0n) : enter;

  const places = new Map();
  return {
    module,
    place,
    at: place.at,
    first: place.first - FIRST_SLOT,
    exported: (name) => exports[name],
    // The address of a variable, the place of a routine in the table; 0 when there is none
    find(name) {
      const found = exports[name];
      if (found === undefined) return 0;
      if (found instanceof WebAssembly.Global) return Number(found.value);
      if (!places.has(name)) places.set(name, Number(table.grow(1n, found)));
      return places.get(name);
    },
    start: () => entry(1),
    stop: () => entry(0),
    stopNow: () => enter(0),
  };
}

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
  adam_debug.js - A program's variables for the browser's own debugger (F12)

  Written into the script of a build with debug information, after
  adam_host.js. The source map beside the program (Adam.Wasm.DebugInfo) says
  how each variable is read: a call of adamSee, which the browser makes while
  the program is stopped, in the routine it is stopped in. It gives the value
  as a JavaScript one that shows as Adam means it: a record with its fields,
  a string as text, a choices value by its name, what a reference holds.
  Nothing here changes the program.
*******************************************************************************/

import { adamDecoder } from "./adam_host.js";

// The most of a text and of an array that is shown
const SEE_TEXT = 10000;
const SEE_ITEMS = 1000;
// The runtime's blocks: a count, a length, what they hold; an object's block
const SEE_LENGTH = 8;
const SEE_DATA = 16;
const SEE_OBJECT = 24;

// A program's types as its section "adam_types" has them, each with the class its values show as
function seeTypes(module) {
  const [section] = WebAssembly.Module.customSections(module, "adam_types");
  return JSON.parse(adamDecoder.decode(section)).map((type) => {
    if (type === 0) return null;
    const [letter, name, size, target, count, fields, values] = type;
    const shown = class {};
    Object.defineProperty(shown, "name", { value: name });
    return { letter, name, size, target, count, fields, values: new Map(values), shown };
  });
}

// What reads the values of the program whose memory memoryOf() gives. The memory's view is handed
// on, never kept: it may have grown since, and the browser asks for a value under the pointer only
// from code that changes nothing
function seeReader(types, memoryOf) {
  const word = (view, at) => Number(view.getBigUint64(at, true));
  const address = (value) => "0x" + value.toString(16);

  // A whole number of `size` bytes, a BigInt only when no Number has it
  function whole(view, at, size, signed) {
    if (size === 1) return signed ? view.getInt8(at) : view.getUint8(at);
    if (size === 2) return signed ? view.getInt16(at, true) : view.getUint16(at, true);
    if (size === 4) return signed ? view.getInt32(at, true) : view.getUint32(at, true);
    const value = signed ? view.getBigInt64(at, true) : view.getBigUint64(at, true);
    return Number.isSafeInteger(Number(value)) ? Number(value) : value;
  }

  // The shortest number that is this float32
  function single(value) {
    for (let digits = 6; digits < 10; digits++) {
      const short = Number(value.toPrecision(digits));
      if (Math.fround(short) === value) return short;
    }
    return value;
  }

  function text(view, at, wide) {
    const block = word(view, at);
    if (block === 0) return "";
    const length = word(view, block + SEE_LENGTH);
    const count = Math.min(length, SEE_TEXT);
    const bytes = new Uint8Array(view.buffer, block + SEE_DATA, wide ? count * 2 : count).slice();
    const shown = (wide ? new TextDecoder("utf-16le") : adamDecoder).decode(bytes);
    return count < length ? shown + "…" : shown;
  }

  // The part `name` of `owner`: a value now, or, when it is somewhere else, once it is opened
  function put(owner, name, view, at, type) {
    const letter = types[type]?.letter;
    const away = (letter === "p" || letter === "R" || letter === "O" || letter === "W") && word(view, at) !== 0;
    Object.defineProperty(owner, name, away ?
      { enumerable: true, configurable: true, get: () => read(new DataView(memoryOf().buffer), at, type) } :
      { enumerable: true, configurable: true, writable: true, value: read(view, at, type) });
  }

  function items(view, at, count, type) {
    const list = [];
    const size = types[type]?.size ?? 0;
    for (let index = 0; index < Math.min(count, SEE_ITEMS); index++) put(list, index, view, at + index * size, type);
    if (count > SEE_ITEMS) list.push(`… ${count - SEE_ITEMS} more`);
    return list;
  }

  function object(view, at, type) {
    const value = new type.shown();
    for (const [name, offset, kind, first, bits] of type.fields) {
      if (bits === 0) {
        put(value, name, view, at + offset, kind);
        continue;
      }
      const { letter, size } = types[kind];
      const held = BigInt(whole(view, at + offset, size, false)) >> BigInt(first);
      const part = letter === "i" ? BigInt.asIntN(bits, held) : BigInt.asUintN(bits, held);
      value[name] = letter === "b" ? part !== 0n : Number(part);
    }
    return value;
  }

  // What an address or a reference leads to, whose own type is `target`
  function there(view, at, target) {
    const type = types[target];
    if (type === null || type.letter === "x" || type.letter === "?") return address(at);
    if (type.letter === "r") return object(view, at, type);
    const value = {};
    put(value, "^", view, at, target);
    return value;
  }

  function read(view, at, number) {
    const type = types[number];
    if (type === null) return address(word(view, at));
    switch (type.letter) {
      case "i": case "u": return whole(view, at, type.size, type.letter === "i");
      case "f": return type.size === 4 ? single(view.getFloat32(at, true)) : view.getFloat64(at, true);
      case "b": return whole(view, at, type.size, false) !== 0;
      case "c": case "w": return String.fromCharCode(whole(view, at, type.size, false));
      case "e": {
        const value = whole(view, at, type.size, true);
        return type.values.has(value) ? `${type.name}.${type.values.get(value)}` : value;
      }
      case "s": case "S": return text(view, at, type.letter === "S");
      case "r": return object(view, at, type);
      case "a": return items(view, at, type.count, type.target);
      case "d": {
        const block = word(view, at);
        return block === 0 ? [] : items(view, block + SEE_DATA, word(view, block + SEE_LENGTH), type.target);
      }
      case "V": return items(view, word(view, at), word(view, at + SEE_LENGTH), type.target);
      case "m": return new Set(type.fields.filter(([, offset, , first]) =>
        (view.getUint8(at + offset) >> first) & 1).map(([name]) => name));
      case "&": return word(view, at) === 0 ? undefined : read(view, word(view, at), type.target);
      case "p": return word(view, at) === 0 ? null : there(view, word(view, at), type.target);
      case "R": case "O": case "W": {
        const block = word(view, at);
        // a weak one's object may have ended
        if (block === 0 || (type.letter === "W" && view.getBigInt64(block, true) <= 0n)) return null;
        return there(view, block + SEE_OBJECT, type.target);
      }
      default: return word(view, at) === 0 ? null : address(word(view, at));
    }
  }
  return (at, type) => read(new DataView(memoryOf().buffer), at, type);
}

// What the source maps call: the value `offset` bytes into the frame the local `base` holds (null:
// into the program's own data), of the program's type `type`
function seeMaker() {
  const programs = new Map();
  const see = (name, base, offset, type) => {
    const program = programs.get(name);
    program.read ??= seeReader(seeTypes(program.module), program.memoryOf);
    return program.read(offset + (base === null ? program.moved : Number(base.value)), type);
  };
  see.programs = programs;
  return see;
}

// The program `name`, made of `module`, known to adamSee; memoryOf() gives its memory
function adamSeeing(name, module, memoryOf) {
  globalThis.adamSee ??= seeMaker();
  globalThis.adamSee.programs.set(name, { module, memoryOf, moved: 0, read: null });
}

// How far its data moved, once that is known
function adamSeeingMoved(name, moved) {
  globalThis.adamSee.programs.get(name).moved = moved;
}

// The module `bytes` saying where its source map is: a module made of bytes has no address of its
// own that a map's name could be beside
function adamMapBytes(bytes, map) {
  const name = new TextEncoder().encode("sourceMappingURL");
  const place = new TextEncoder().encode(new URL(map, import.meta.url).href);
  const size = (value) => {
    const list = [];
    for (; value > 127; value >>>= 7) list.push((value & 127) | 128);
    return [...list, value];
  };
  const body = [...size(name.length), ...name, ...size(place.length), ...place];
  const section = [0, ...size(body.length), ...body];
  const all = new Uint8Array(bytes.length + section.length);
  all.set(bytes);
  all.set(section, bytes.length);
  return all;
}

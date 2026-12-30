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
  adam_files.js - The files beside a dll's script, in a page and in Node

  Written into <name>.js and <name>.shared.js, the two scripts of a dll. In
  a page a file is fetched, which any web host gives; under Node (the script
  has a file: address) it is read from the disk.
*******************************************************************************/

const SCRIPT = new URL(import.meta.url);

// The bytes of the file at `path` beside the script
async function adamBytes(path) {
  const place = new URL(path, SCRIPT);
  if (place.protocol === "file:") {
    const { readFile } = await import("node:fs/promises");
    return new Uint8Array(await readFile(place));
  }
  const answer = await fetch(place);
  if (!answer.ok) throw new Error(`${answer.url}: ${answer.status} ${answer.statusText}`);
  return new Uint8Array(await answer.arrayBuffer());
}

// The WebAssembly module at `path` beside the script
const adamModule = async (path) => WebAssembly.compile(adamMapped(await adamBytes(path), path));

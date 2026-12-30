/*******************************************************************************
  Adam™ Programming Language

  Copyright © 2026-present tinyBigGAMES™ LLC
  All Rights Reserved.

  https://adamlang.org

  SPDX-License-Identifier: MPL-2.0

  This Source Code Form is subject to the terms of the
  Mozilla Public License, v. 2.0. If a copy of the MPL
  was not distributed with this file, You can obtain one
  at https://mozilla.org/MPL/2.0/.
-------------------------------------------------------------------------------
  put_line.js - the one routine smooth_or_stuck.adam has written in JavaScript
*******************************************************************************/

// `bytes` lies in the program's memory: the copy is the browser's to keep
export function PutLine(pen, bytes, line) {
  pen.putImageData(new ImageData(new Uint8ClampedArray(bytes), bytes.length / 4, 1), 0, line);
}

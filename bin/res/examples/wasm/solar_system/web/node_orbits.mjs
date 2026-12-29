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
  node_orbits.mjs - Node calling the dll orbits, as it calls any module

  Build the dll first (orbits\src\orbits.adam says how), then:
    node res/examples/wasm/solar_system/web/node_orbits.mjs
  It needs a Node with WebAssembly's 64-bit memory (24 or later).
*******************************************************************************/

import { PlanetCount, PlanetX, PlanetY, Greet, adam_end } from "../orbits/output/bin/wasm64-none-js/debug/orbits.js";
console.log(Greet("Node"));
for (let i = 0; i < PlanetCount(); i++) console.log(`planet ${i} at 4 s: ${PlanetX(i, 4).toFixed(3)}, ${PlanetY(i, 4).toFixed(3)}`);
try { PlanetX(99, 0); } catch (error) { console.log("caught:", error.message.split("\n")[0]); }
adam_end();

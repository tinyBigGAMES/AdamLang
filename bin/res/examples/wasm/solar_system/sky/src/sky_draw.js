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
  sky_draw.js - what sky.adam draws with: a plain JavaScript module. What it
  exports is what the program's `external "sky_draw.js"` routines call.
*******************************************************************************/

const canvas = document.getElementById("sky");
const pen = canvas.getContext("2d");
const colours = ["#9cadc4", "#f4c24f", "#3bd8ff", "#ff9f6b", "#8f7bff", "#3fdc98"];
let stopped = false;
document.getElementById("stop").addEventListener("click", () => { stopped = true; });
addEventListener("keydown", (event) => { if (event.key === "Escape") stopped = true; });

export function Draw(places) {
  const size = Math.min(canvas.clientWidth, canvas.clientHeight);
  const scale = devicePixelRatio || 1;
  canvas.width = canvas.clientWidth * scale;
  canvas.height = canvas.clientHeight * scale;
  pen.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
  const reach = size / 2 - 16;
  for (let i = 0; i < places.length; i += 2) {
    pen.beginPath();
    pen.arc(0, 0, Math.hypot(places[i], places[i + 1]) * reach, 0, 7);
    pen.strokeStyle = "rgb(120 210 255 / 0.18)";
    pen.stroke();
  }
  pen.shadowBlur = 24;
  pen.shadowColor = pen.fillStyle = "#f4c24f";
  pen.beginPath(); pen.arc(0, 0, size * 0.035, 0, 7); pen.fill();
  pen.shadowBlur = 12;
  for (let i = 0; i < places.length; i += 2) {
    pen.shadowColor = pen.fillStyle = colours[(i / 2) % colours.length];
    pen.beginPath();
    pen.arc(places[i] * reach, places[i + 1] * reach, size * (0.010 + 0.002 * (i / 2)), 0, 7);
    pen.fill();
  }
}

export const Stopped = () => stopped;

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
  web_video.js - the page's side of System.Web.Video.Ext: a video is a player
  as music is (web_audio.js) and a picture that changes by itself
  (web_canvas.js), so it is drawn as any other.
*******************************************************************************/

import { fileOf } from "./web_window.js";
import { addPicture } from "./web_canvas.js";
import { addMedia, mediaElement, MediaDrop, tried } from "./web_audio.js";

async function videoOf(blob) {
  const number = await addMedia("video", blob);
  const element = mediaElement(number);
  if (element.videoWidth === 0) {
    MediaDrop(number);
    throw new Error("it has no picture");
  }
  element.playsInline = true;
  return number;
}
export async function VideoLoad(path) { return tried(async () => videoOf(await (await fileOf(path)).blob())); }
// `bytes` are the program's own memory: the blob has a copy
export async function VideoFrom(bytes) { return tried(() => videoOf(new Blob([bytes.slice()]))); }

// The number web_canvas.js knows its picture by from here on
export function VideoPicture(number) {
  const element = mediaElement(number);
  return addPicture(element, element.videoWidth, element.videoHeight, true);
}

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
  web_media.js - the page's side of System.Web.Media.Ext: the camera as a
  picture that changes by itself (web_canvas.js), and what the microphone
  hears, measured and recorded.
*******************************************************************************/

import { addPicture } from "./web_canvas.js";
import { whenHeard } from "./web_audio.js";

// Those that are open, for when the program is over
const open = new Set();

const FAULTS = {
  NotAllowedError: "the person did not allow it",
  NotFoundError: "there is none",
  OverconstrainedError: "there is none like that",
  NotReadableError: "another program is using it",
};
// How long a camera may take to its first picture, in milliseconds
const CAMERA_WAIT = 10000;
const faultOf = (error) => FAULTS[error.name] ?? error.message;

async function streamOf(wanted) {
  if (navigator.mediaDevices === undefined) throw new Error("only a page that came by https:// may ask for it");
  return navigator.mediaDevices.getUserMedia(wanted);
}

const newMedia = () =>
  ({ stream: null, fault: "", element: null, context: null, listener: null, recorder: null, parts: [] });

// `begin` once the person allowed it; what fails is the media's fault
async function opened(wanted, begin) {
  const media = newMedia();
  try {
    media.stream = await streamOf(wanted);
    await begin(media);
    open.add(media);
  } catch (error) {
    media.fault = faultOf(error);
    MediaStop(media);
    media.stream = null;
  }
  return media;
}

// side: 0 any, 1 the one that looks at the person, 2 the one that looks away
const camera = (width, height, side) => opened({
  video: { width: { ideal: width }, height: { ideal: height }, facingMode: [undefined, "user", "environment"][side] },
}, async (media) => {
  media.element = document.createElement("video");
  media.element.muted = true;
  media.element.playsInline = true;
  media.element.srcObject = media.stream;
  // one that is there and shows nothing would be waited for without end
  await Promise.race([media.element.play(), new Promise((go, stop) => {
    setTimeout(() => stop(new Error("it gives no picture")), CAMERA_WAIT);
  })]);
});
export async function CameraOpen(width, height, side) { return camera(width, height, side); }
export const CameraStart = (width, height, side, act) => { camera(width, height, side).then((media) => { act(media); }); };
export const CameraPicture = (media) =>
  addPicture(media.element, media.element.videoWidth, media.element.videoHeight, true);

const microphone = () => opened({ audio: true }, (media) => {
  const context = media.context = new AudioContext();
  const listener = media.listener = context.createAnalyser();
  // as many of the last samples as it keeps
  listener.fftSize = 32768;
  context.createMediaStreamSource(media.stream).connect(listener);
  whenHeard(() => { if (context.state === "suspended") context.resume().catch(() => {}); });
});
export async function MicrophoneOpen() { return microphone(); }
export const MicrophoneStart = (act) => { microphone().then((media) => { act(media); }); };
export const MicrophoneRate = (media) => media?.context?.sampleRate ?? 0;

export const MediaThere = (media) => media !== null && media.stream !== null;
export const MediaRunning = (media) =>
  MediaThere(media) && media.stream.getTracks().some((track) => track.readyState === "live");
export const MediaWhy = (media) => (media === null ? "it was never opened" : media.fault);

export function MicrophoneSamples(media, count) {
  const listener = media?.listener ?? null;
  if (listener === null || count <= 0) return new Float32Array(0);
  const all = new Float32Array(listener.fftSize);
  listener.getFloatTimeDomainData(all);
  return all.slice(-count);
}

export function MicrophoneRecord(media) {
  if (!MediaRunning(media) || media.recorder !== null) return;
  media.parts = [];
  media.recorder = new MediaRecorder(media.stream);
  media.recorder.ondataavailable = (event) => { media.parts.push(event.data); };
  media.recorder.start();
}
export async function MicrophoneRecorded(media) {
  const recorder = media?.recorder ?? null;
  if (recorder === null) return new Uint8Array(0);
  if (recorder.state !== "inactive") {
    await new Promise((go) => { recorder.onstop = go; recorder.stop(); });
  }
  media.recorder = null;
  return new Uint8Array(await new Blob(media.parts).arrayBuffer());
}

export function MediaStop(media) {
  if (media === null) return;
  open.delete(media);
  for (const track of media.stream?.getTracks() ?? []) track.stop();
  if (media.element !== null) media.element.srcObject = null;
  media.context?.close().catch(() => {});
  media.context = media.listener = null;
}
// The program is over, in whatever way (adam_page.js): the camera's light goes out
addEventListener("adam-end", () => { for (const media of [...open]) MediaStop(media); });

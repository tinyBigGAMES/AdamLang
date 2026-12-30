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
  web_audio.js - the page's side of System.Web.Audio.Ext, and of what
  System.Web.Video.Ext shares with it: the way out, which a browser opens with
  the first key or click, sounds, and what plays from a file (music, a video).
*******************************************************************************/

import { fileOf } from "./web_window.js";

// What it takes to be heard: every sound goes through `master`; `sides` listen to what comes out
const out = { context: null, master: null, sides: [], heard: null };
// What is done as soon as the page may sound
const waiting = new Set();
// A person has touched the page: from then on what is made may sound by itself
let touched = navigator.userActivation?.hasBeenActive ?? false;
let fault = "";

const TOUCHES = ["keydown", "pointerdown", "pointerup", "click"];
// How many of the last samples Level looks at (a power of two): some 40 ms
const LISTENED = 2048;

export const mayStart = () => touched || out.context?.state === "running";

// Done now, or as soon as the page may sound
export function whenHeard(act) {
  if (mayStart()) act(); else waiting.add(act);
}

function start() {
  for (const name of TOUCHES) removeEventListener(name, onTouch, true);
  const acts = [...waiting];
  waiting.clear();
  for (const act of acts) act();
}

// A page's own events are no touch; nor is every one of a person's (a finger that only came down,
// Escape): the browser says which
function onTouch(event) {
  if (!event.isTrusted || !(navigator.userActivation?.hasBeenActive ?? true)) return;
  touched = true;
  out.context?.resume().catch(() => {});
  start();
}
if (!touched) for (const name of TOUCHES) addEventListener(name, onTouch, true);

// The way out, made when it is first needed
function need() {
  if (out.context !== null) return out.context;
  const context = new AudioContext();
  const master = context.createGain();
  const split = context.createChannelSplitter(2);
  master.connect(context.destination);
  master.connect(split);
  out.sides = [0, 1].map((side) => {
    const listener = context.createAnalyser();
    listener.fftSize = LISTENED;
    split.connect(listener, side);
    return listener;
  });
  out.heard = new Float32Array(LISTENED);
  out.context = context;
  out.master = master;
  // Some browsers let a page sound at once that is visited often
  context.addEventListener("statechange", () => { if (context.state === "running") start(); });
  return context;
}

export function AudioReady() {
  if (typeof AudioContext === "undefined") return false;
  need();
  return true;
}
export const AudioWaiting = () => { need(); return !mayStart(); };
export const AudioVolume = () => { need(); return out.master.gain.value; };
export const AudioSetVolume = (volume) => { need(); out.master.gain.value = volume; };

// The loudest that came out just now, of both sides
export function AudioLevel() {
  if (out.context?.state !== "running") return 0;
  let most = 0;
  for (const side of out.sides) {
    side.getFloatTimeDomainData(out.heard);
    for (const value of out.heard) most = Math.max(most, Math.abs(value));
  }
  return most;
}

export function AudioQuiet() {
  for (const voice of voices.values()) stopVoice(voice);
  for (const media of played.values()) stopMedia(media);
}
// The program is over, in whatever way (adam_page.js)
addEventListener("adam-end", AudioQuiet);

// ---- the way of one voice: its volume, and its side once it has one ----

function newWay() {
  const volume = need().createGain();
  volume.connect(out.master);
  return { volume, side: null };
}

// pan: 0 left, 0.5 the middle, 1 right. A voice in the middle goes past the panner, which would
// make one of a single channel softer
function setSide(way, pan) {
  if (way.side === null) {
    if (pan === 0.5) return;
    way.side = out.context.createStereoPanner();
    way.side.connect(out.master);
    way.volume.disconnect();
    way.volume.connect(way.side);
  }
  way.side.pan.value = Math.min(1, Math.max(0, pan)) * 2 - 1;
}

function dropWay(way) {
  way.volume.disconnect();
  way.side?.disconnect();
}

// ---- sounds: whole in memory, a voice each ----

const STOPPED = 0;
const PLAYING = 1;
const PAUSED = 2;

// buffer: the samples; node: what plays them now; from: the second it began at, `since` when
const voices = new Map();
let made = 0;

function addVoice(buffer) {
  voices.set(++made, { buffer, way: newWay(), node: null, state: STOPPED, pitch: 1, from: 0, since: 0 });
  return made;
}

// What `load` gives, a number; 0 when it throws, and MediaFault says why
export async function tried(load) {
  fault = "";
  try {
    return await load();
  } catch (error) {
    fault = error.message;
    return 0;
  }
}
export const MediaFault = () => fault;

async function soundOf(bytes) {
  let buffer;
  try {
    buffer = await need().decodeAudioData(bytes);
  } catch {
    throw new Error("the browser finds no sound in it that it can play");
  }
  return addVoice(buffer);
}
export async function SoundLoad(path) { return tried(async () => soundOf(await (await fileOf(path)).arrayBuffer())); }
// `bytes` and `samples` are the program's own memory: what is kept of them is a copy
export async function SoundFrom(bytes) { return tried(() => soundOf(bytes.slice().buffer)); }

// `samples`: a frame after the other, one for each channel in it
export function SoundOf(rate, channels, samples) {
  fault = "";
  try {
    const frames = Math.floor(samples.length / Math.max(1, channels));
    const buffer = need().createBuffer(channels, frames, rate);
    for (let channel = 0; channel < channels; channel++) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < frames; i++) data[i] = samples[i * channels + channel];
    }
    return addVoice(buffer);
  } catch {
    fault = `the browser has no sound of ${samples.length} samples, ${channels} channels, ${rate} a second`;
    return 0;
  }
}

export const SoundAgain = (number) => addVoice(voices.get(number).buffer);

function haltVoice(voice) {
  const { node } = voice;
  voice.node = null;
  if (node === null) return;
  node.stop();
  node.disconnect();
}

function stopVoice(voice) {
  haltVoice(voice);
  voice.state = STOPPED;
  voice.from = 0;
}

function playVoice(voice, from) {
  haltVoice(voice);
  const node = out.context.createBufferSource();
  node.buffer = voice.buffer;
  node.playbackRate.value = voice.pitch;
  node.connect(voice.way.volume);
  node.addEventListener("ended", () => { if (voice.node === node) stopVoice(voice); });
  voice.node = node;
  voice.state = PLAYING;
  voice.from = from;
  voice.since = out.context.currentTime;
  node.start(0, from);
}

// Where in its samples it is, in seconds
const placeOf = (voice) => voice.from + (out.context.currentTime - voice.since) * voice.pitch;

export function SoundDrop(number) {
  const voice = voices.get(number);
  if (voice === undefined) return;
  stopVoice(voice);
  dropWay(voice.way);
  voices.delete(number);
}

// what: 0 stop, 1 play from its start, 2 pause, 3 go on. A sound that may not be heard yet is not
// kept for later: it would come at the wrong moment
export function SoundDo(number, what) {
  const voice = voices.get(number);
  if (what === 0) {
    stopVoice(voice);
  } else if (what === 1) {
    if (mayStart()) playVoice(voice, 0);
  } else if (what === 2) {
    if (voice.state !== PLAYING) return;
    voice.from = placeOf(voice);
    haltVoice(voice);
    voice.state = PAUSED;
  } else if (voice.state === PAUSED) {
    playVoice(voice, voice.from);
  }
}
export const SoundPlaying = (number) => voices.get(number).state === PLAYING;

// what: 0 its volume, 1 its pitch, 2 its side
export function SoundSet(number, what, value) {
  const voice = voices.get(number);
  if (what === 0) {
    voice.way.volume.gain.value = value;
  } else if (what === 1) {
    if (voice.state === PLAYING) {
      voice.from = placeOf(voice);
      voice.since = out.context.currentTime;
      voice.node.playbackRate.value = value;
    }
    voice.pitch = value;
  } else {
    setSide(voice.way, value);
  }
}

// ---- what plays from a file as it is read: music, a video ----

// element: the browser's player; address: its file's; joined: its sound goes our way
const played = new Map();

const once = (element, name) => new Promise((go, no) => {
  element.addEventListener(name, go, { once: true });
  element.addEventListener("error", () => no(new Error("the browser cannot play it")), { once: true });
});

// The player of `blob`, `kind` "audio" or "video", at its start and not playing; its number
export async function addMedia(kind, blob) {
  const element = document.createElement(kind);
  const address = URL.createObjectURL(blob);
  try {
    const there = once(element, "loadeddata");
    element.preload = "auto";
    element.src = address;
    await there;
    if (!Number.isFinite(element.duration)) {
      // A recording says how long it is only once its end was seen
      const seen = once(element, "seeked");
      element.currentTime = Number.MAX_SAFE_INTEGER;
      await seen;
      const back = once(element, "seeked");
      element.currentTime = 0;
      await back;
    }
  } catch (error) {
    URL.revokeObjectURL(address);
    throw error;
  }
  element.preservesPitch = false;
  const media = { element, address, way: newWay(), joined: false, state: STOPPED, go: null };
  media.go = () => {
    if (!media.joined) {
      media.joined = true;
      out.context.createMediaElementSource(element).connect(media.way.volume);
    }
    element.muted = false;
    if (media.state === PLAYING) element.play().catch(() => {});
  };
  element.addEventListener("ended", () => { if (media.state === PLAYING) stopMedia(media); });
  played.set(++made, media);
  return made;
}
export const mediaElement = (number) => played.get(number).element;

function stopMedia(media) {
  waiting.delete(media.go);
  media.state = STOPPED;
  media.element.pause();
  media.element.currentTime = 0;
}

export async function MusicLoad(path) { return tried(async () => addMedia("audio", await (await fileOf(path)).blob())); }
export async function MusicFrom(bytes) { return tried(() => addMedia("audio", new Blob([bytes.slice()]))); }

export function MediaDrop(number) {
  const media = played.get(number);
  if (media === undefined) return;
  stopMedia(media);
  dropWay(media.way);
  media.element.removeAttribute("src");
  media.element.load();
  URL.revokeObjectURL(media.address);
  played.delete(number);
}

// what: 0 stop, 1 play, 2 pause. Music waits for the first touch; a video plays without its sound
// until then, which a browser allows
export function MediaDo(number, what) {
  const media = played.get(number);
  if (what === 0) {
    stopMedia(media);
  } else if (what === 1) {
    media.state = PLAYING;
    if (!mayStart() && media.element instanceof HTMLVideoElement) {
      media.element.muted = true;
      media.element.play().catch(() => {});
    }
    whenHeard(media.go);
  } else if (media.state === PLAYING) {
    waiting.delete(media.go);
    media.state = PAUSED;
    media.element.pause();
  }
}
// 0 stopped, 1 playing, 2 paused
export const MediaState = (number) => played.get(number).state;

// what: 0 its volume, 1 its pitch, 2 its side, 3 whether it begins again at its end, 4 where it is
export function MediaSet(number, what, value) {
  const { element, way } = played.get(number);
  if (what === 0) way.volume.gain.value = value;
  else if (what === 1) element.playbackRate = Math.min(16, Math.max(0.0625, value));
  else if (what === 2) setSide(way, value);
  else if (what === 3) element.loop = value !== 0;
  else element.currentTime = Math.min(element.duration, Math.max(0, value));
}
// what: 0 where it is, 1 how long it is, 2 whether it begins again at its end
export function MediaValue(number, what) {
  const { element } = played.get(number);
  return what === 0 ? element.currentTime : what === 1 ? element.duration : element.loop ? 1 : 0;
}

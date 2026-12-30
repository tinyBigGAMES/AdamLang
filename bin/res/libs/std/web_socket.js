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
  web_socket.js - the page's side of System.Web.Socket.Ext: a browser's
  WebSocket whose messages wait in a list until the program takes them.
*******************************************************************************/

// Those that are not closed, for when the program is over
const alive = new Set();

function ended(line, fault) {
  alive.delete(line);
  line.fault = fault;
  line.over = true;
  line.wake?.();
  line.onClose?.();
}

function open(url) {
  const line = { socket: null, waiting: [], fault: "", over: false, wake: null, onMessage: null, onClose: null };
  line.ready = new Promise((go) => {
    try {
      line.socket = new WebSocket(url);
    } catch (error) {
      line.fault = error.message;
      line.over = true;
      go(line);
      return;
    }
    let opened = false;
    line.socket.binaryType = "arraybuffer";
    line.socket.onopen = () => { opened = true; alive.add(line); go(line); };
    line.socket.onmessage = (event) => {
      if (line.onMessage !== null) { line.onMessage(asText(event.data)); return; }
      line.waiting.push(event.data);
      line.wake?.();
    };
    line.socket.onclose = (event) => {
      const why = event.reason !== "" ? event.reason : `the server closed it (${event.code})`;
      ended(line, !opened ? "no connection came about"
        : event.code === 1006 ? "the connection was lost" : event.code === 1000 || line.closing ? "" : why);
      go(line);
    };
  });
  return line;
}

export async function SocketOpen(url) { return open(url).ready; }
export const SocketStart = (url, act) => { open(url).ready.then((line) => { act(line); }); };
export const SocketIsOpen = (line) => line !== null && !line.over && line.socket.readyState === WebSocket.OPEN;
export const SocketFault = (line) => (line === null ? "it was never opened" : line.fault);

export function SocketSend(line, text) {
  if (!SocketIsOpen(line)) return false;
  line.socket.send(text);
  return true;
}
// `bytes` are the program's own memory: what goes out is a copy
export const SocketSendBytes = (line, bytes) => SocketSend(line, bytes.slice());

const asText = (data) => (typeof data === "string" ? data : new TextDecoder().decode(data));
const asBytes = (data) => (typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data));

export const SocketWaiting = (line) => line?.waiting.length ?? 0;
// Until a message is there; false when none comes any more
export async function SocketNext(line) {
  while (line !== null && line.waiting.length === 0 && !line.over) await new Promise((go) => { line.wake = go; });
  if (line === null) return false;
  line.wake = null;
  return line.waiting.length > 0;
}
export const SocketTake = (line) => asText(line.waiting.shift());
export const SocketTakeBytes = (line) => asBytes(line.waiting.shift());

export function SocketOnMessage(line, act) {
  if (line === null) return;
  line.onMessage = act;
  // those that came before
  while (act !== null && line.onMessage === act && line.waiting.length > 0) act(asText(line.waiting.shift()));
}
export const SocketOnClose = (line, act) => { if (line !== null) line.onClose = act; };

export function SocketClose(line) {
  if (line === null || line.socket === null) return;
  line.closing = true;
  line.socket.close(1000);
}
// The program is over, in whatever way (adam_page.js)
addEventListener("adam-end", () => {
  for (const line of [...alive]) {
    line.onMessage = line.onClose = null;
    SocketClose(line);
  }
});

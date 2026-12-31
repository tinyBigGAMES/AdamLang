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
  worker.js - the part of morse_pocket.adam that runs beside the page: every
  file the page asks for is asked here first

  The network when it answers, and what it gave kept for the next time; the
  pocket when there is none, or when the page has pulled the plug.
*******************************************************************************/
"use strict";
const POCKET = "morse-pocket";
// The browser stops a worker that has nothing to do and starts it anew: what it must not forget lies in a cache
const PLUG = "morse-plug";

// A new worker takes over at once, the page that is open included
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("message", (event) => event.waitUntil(plug(event.data === "out")));

async function plug(out) {
  const note = await caches.open(PLUG);
  await (out ? note.put("out", new Response("")) : note.delete("out"));
}

async function answer(request) {
  const page = request.mode === "navigate";
  // The page is one file, whatever stands behind the ? of its address
  const file = page ? "./" : request;
  const pocket = await caches.open(POCKET);
  if (await caches.match("out", { cacheName: PLUG }) === undefined) {
    try {
      // Asked each time: the browser's own store would answer without any network. A page being opened is asked
      // for by its address (its request takes no setting), and where it has moved to is for the browser to follow
      const got = await fetch(page ? request.url : request, { cache: "no-cache", redirect: page ? "manual" : "follow" });
      if (got.status === 200) {
        await pocket.put(file, got.clone());
      }
      return got;
    } catch {
      // no network: the pocket
    }
  }
  const kept = await pocket.match(file);
  if (kept === undefined) {
    return new Response("not in the pocket", { status: 504 });
  }
  const headers = new Headers(kept.headers);
  headers.set("x-from", "pocket");
  return new Response(kept.body, { status: 200, headers });
}

self.addEventListener("fetch", (event) => {
  const asked = new URL(event.request.url);
  // Under /adam/ is what joins the page to the terminal of adam build -r: never a file to keep
  if (event.request.method === "GET" && asked.origin === location.origin && !asked.pathname.startsWith("/adam/")) {
    event.respondWith(answer(event.request));
  }
});

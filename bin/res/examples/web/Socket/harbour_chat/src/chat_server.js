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
  chat_server.js - the small server of harbour_chat.adam: gives the page and
  passes what one says to all the others

  Run it with Node, no package needed, once the page is built:
    node chat_server.js [port]
  It gives the newest of the page's builds. Everybody on the network can reach it.
*******************************************************************************/
"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");

const port = Number(process.argv[2]) || 8090;
const builds = path.join(__dirname, "..", "output", "bin", "wasm64-none-js");
const kinds = { ".html": "text/html", ".js": "text/javascript", ".wasm": "application/wasm" };
const longest = 16 * 1024;

// The page's folder that was built last, debug or release
function site() {
  const all = fs.existsSync(builds) ? fs.readdirSync(builds).map((mode) => path.join(builds, mode, "harbour_chat")) : [];
  const there = all.filter((folder) => fs.existsSync(path.join(folder, "index.html")));
  there.sort((a, b) => fs.statSync(path.join(b, "index.html")).mtimeMs - fs.statSync(path.join(a, "index.html")).mtimeMs);
  return there[0];
}

const server = http.createServer((request, response) => {
  const root = site();
  if (!root) {
    response.writeHead(503).end("Build the page first: adam build res/examples/web/Socket/harbour_chat");
    return;
  }
  const name = decodeURIComponent(new URL(request.url, "http://here").pathname);
  const file = path.join(root, name === "/" ? "index.html" : name);
  // Nothing outside the page's own folder is given away
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { "content-type": kinds[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
  fs.createReadStream(file).pipe(response);
});

const people = new Set();

// One message as the browser reads it: a byte for its kind, its length, then itself (RFC 6455)
function frame(kind, data) {
  let head;
  if (data.length < 126) {
    head = Buffer.from([0x80 | kind, data.length]);
  } else {
    head = Buffer.alloc(4);
    head[0] = 0x80 | kind;
    head[1] = 126;
    head.writeUInt16BE(data.length, 2);
  }
  return Buffer.concat([head, data]);
}

function toAll(text, except) {
  for (const one of people) {
    if (one !== except) {
      one.write(frame(1, Buffer.from(text)));
    }
  }
}

function count() {
  toAll(JSON.stringify({ kind: "room", from: "", name: "", text: String(people.size) }));
}

server.on("upgrade", (request, socket) => {
  const key = request.headers["sec-websocket-key"];
  if (!key || new URL(request.url, "http://here").pathname !== "/chat") {
    socket.destroy();
    return;
  }
  const answer = createHash("sha1").update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
  socket.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + answer + "\r\n\r\n");
  people.add(socket);
  count();
  let waiting = Buffer.alloc(0);

  socket.on("data", (bytes) => {
    waiting = Buffer.concat([waiting, bytes]);
    // Several messages may come at once, and one in pieces
    while (waiting.length >= 2) {
      const kind = waiting[0] & 15;
      let size = waiting[1] & 127;
      let at = 2;
      if (size === 126) {
        if (waiting.length < 4) {
          return;
        }
        size = waiting.readUInt16BE(2);
        at = 4;
      }
      // Longer than any message of the page, or not masked as a browser's are: not one of ours
      if (size > longest || !(waiting[1] & 128)) {
        socket.destroy();
        return;
      }
      if (waiting.length < at + 4 + size) {
        return;
      }
      const mask = waiting.subarray(at, at + 4);
      const data = Buffer.from(waiting.subarray(at + 4, at + 4 + size)).map((byte, index) => byte ^ mask[index & 3]);
      waiting = waiting.subarray(at + 4 + size);
      if (kind === 1) {
        toAll(data.toString(), socket);
      } else if (kind === 8) {
        socket.end(frame(8, data));
      } else if (kind === 9) {
        socket.write(frame(10, data));
      }
    }
  });
  const gone = () => {
    if (people.delete(socket)) {
      count();
    }
  };
  socket.on("close", gone);
  socket.on("error", gone);
});

server.listen(port, () => console.log("Harbour Chat: http://localhost:" + port));

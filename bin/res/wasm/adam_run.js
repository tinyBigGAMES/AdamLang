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
  adam_run.js - A program's folder opened as a web server gives it

    <node> adam_run.js <folder>/<name>.wasm argument ..
  What adam build -r starts: the Electron beside adam as a plain Node. It
  serves the folder on this machine alone (127.0.0.1), opens it in a window
  (the same Electron once more, program-window.js in the editor's), and is
  the program's standard streams and exit code here. The window ends with
  it, it ends with the window and with the adam that started it.
  In the environment: ADAM_PROGRAM_QUIET keeps the window off the screen and
  what the page stores nowhere once it ended (a test's); ADAM_PROGRAM_KEYBOARD says standard input is a console's keyboard,
  which Windows does not hand to a program that has windows.
*******************************************************************************/

import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { createReadStream, mkdtempSync, openSync, readdirSync, readFileSync, rmSync, statSync, writeSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, resolve, sep } from "node:path";
import { ReadStream } from "node:tty";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROGRAM = resolve(process.argv[2]);
const FOLDER = dirname(PROGRAM);
const WINDOW_VARIABLE = "ADAM_PROGRAM_WINDOW";
const QUIET_VARIABLE = "ADAM_PROGRAM_QUIET";
const KEYBOARD_VARIABLE = "ADAM_PROGRAM_KEYBOARD";
const NODE_VARIABLE = "ELECTRON_RUN_AS_NODE";
// Where the ports a program picks its own from begin and how many there are (the private range)
const PORT_FIRST = 49152;
const PORT_COUNT = 16384;
// How long the window's own process may take to end, and the system to let go of its files
const WINDOW_END = 3000;
const FILES_RETRIES = 20;
const FILES_RETRY = 100;
// A quiet program's temporary folder: how its name begins, how old one nobody uses any more is
const PASSING_NAME = "adam-program-";
const PASSING_LIFE = 3600000;
// How often the adam that started this one is looked for
const STARTER_LOOK = 500;
// The exit code of a program ended by Ctrl+C, as its system gives it to any other
const INTERRUPTED = process.platform === "win32" ? 0xc000013a | 0 : 130;

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".txt": "text/plain; charset=utf-8",
  ".wasm": "application/wasm", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".avif": "image/avif", ".ico": "image/x-icon",
  ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".flac": "audio/flac", ".m4a": "audio/mp4",
  ".mp4": "video/mp4", ".webm": "video/webm", ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf",
  ".otf": "font/otf",
};

// The word in the page's address: nobody else on this machine knows it, so nobody else writes
// to this terminal or reads from it
const word = randomBytes(16).toString("hex");
const mark = createHash("sha256").update(FOLDER).digest("hex");
const input = keyboard() ?? process.stdin;
const streams = [input, process.stdout, process.stderr];
let window = null;
let ending = false;
let inputGiven = false;
// A quiet program's browser data, gone with it; null when it is the program's to keep
const passing = process.env[QUIET_VARIABLE] !== undefined ? passingFolder() : null;

// The console's keyboard, where it has to be opened; null where standard input is as it should be
function keyboard() {
  if (process.platform !== "win32" || process.env[KEYBOARD_VARIABLE] === undefined || process.stdin.isTTY) return null;
  try {
    return new ReadStream(openSync("\\\\.\\CONIN$", "r+"));
  } catch {
    return null;
  }
}

// A folder of the system's temporary one, those of starts that were cut off (Ctrl+C) taken away
function passingFolder() {
  const all = tmpdir();
  for (const name of readdirSync(all)) {
    if (!name.startsWith(PASSING_NAME)) continue;
    const old = join(all, name);
    try {
      if (Date.now() - statSync(old).mtimeMs > PASSING_LIFE) rmSync(old, { recursive: true, force: true });
    } catch {
      // still somebody's
    }
  }
  return mkdtempSync(join(all, PASSING_NAME));
}

// The program ended: its window's process first, so nothing of it still stands in the folder or
// holds a file when this one is gone
function end(code) {
  if (ending) return;
  ending = true;
  if (input.isTTY) input.setRawMode(false);
  const leave = () => {
    if (passing !== null) {
      try {
        rmSync(passing, { recursive: true, force: true, maxRetries: FILES_RETRIES, retryDelay: FILES_RETRY });
      } catch {
        // the system's own clearing of its temporary folder is left to take it
      }
    }
    process.exit(code);
  };
  if (window === null || window.exitCode !== null || window.signalCode !== null || window.pid === undefined) {
    leave();
    return;
  }
  setTimeout(leave, WINDOW_END);
  window.once("exit", leave);
  window.kill();
}

function write(file, bytes) {
  let at = 0;
  while (at < bytes.length) {
    try {
      at += writeSync(file, bytes, at);
    } catch (error) {
      // a full pipe is tried again; one nobody reads any more takes nothing
      if (error.code !== "EAGAIN") return;
    }
  }
}

const say = (text) => write(2, Buffer.from(text + "\n"));
const size = () => ({ columns: process.stdout.columns ?? 0, rows: process.stdout.rows ?? 0 });

async function bodyOf(request) {
  const parts = [];
  for await (const part of request) parts.push(part);
  return Buffer.concat(parts);
}

function giveJson(answer, value) {
  answer.writeHead(200, { "Content-Type": "application/json" });
  answer.end(JSON.stringify(value));
}

// What the page's link asks (adam_link.js)
async function linked(what, request, answer) {
  if (what === "link.js") {
    answer.writeHead(200, { "Content-Type": TYPES[".js"] });
    answer.end(readFileSync(join(HERE, "adam_link.js")));
  } else if (what === "start") {
    giveJson(answer, { args: process.argv.slice(3), terminals: streams.map((each) => each.isTTY ? 2 : 0), size: size() });
  } else if (what === "out") {
    const body = await bodyOf(request);
    for (let at = 0; at < body.length;) {
      const count = body.readUInt32LE(at + 1);
      write(body[at], body.subarray(at + 5, at + 5 + count));
      at += 5 + count;
    }
    giveJson(answer, size());
  } else if (what === "input") {
    answer.writeHead(200, { "Content-Type": "application/octet-stream" });
    // The program's own request has it, once (adam_link.js posts it). A page may ask for every address
    // it loaded from again, to keep them for a day without a network: it gets an end, not a wait
    if (request.method !== "POST" || inputGiven) {
      answer.end();
      return;
    }
    inputGiven = true;
    answer.flushHeaders();
    input.pipe(answer);
    input.on("error", () => answer.end());
  } else if (what === "keys") {
    if (input.isTTY) input.setRawMode((await bodyOf(request)).toString() === "1");
    answer.end();
  } else if (what === "end") {
    const code = Number((await bodyOf(request)).toString());
    answer.end();
    end(code);
  } else {
    answer.writeHead(404);
    answer.end();
  }
}

// A file of the folder, whole or the piece a Range asks for
function give(path, request, answer) {
  let file = resolve(FOLDER, "." + path);
  if (file !== FOLDER && !file.startsWith(FOLDER.endsWith(sep) ? FOLDER : FOLDER + sep)) {
    answer.writeHead(403);
    answer.end();
    return;
  }
  let facts = statSync(file, { throwIfNoEntry: false });
  if (facts !== undefined && facts.isDirectory()) {
    file = join(file, "index.html");
    facts = statSync(file, { throwIfNoEntry: false });
  }
  if (facts === undefined || !facts.isFile()) {
    answer.writeHead(404, { "Content-Type": TYPES[".txt"] });
    answer.end("Not found");
    return;
  }
  const headers = { "Content-Type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream", "Accept-Ranges": "bytes",
    "Last-Modified": facts.mtime.toUTCString() };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? "");
  let first = 0;
  let last = facts.size - 1;
  if (range !== null && (range[1] !== "" || range[2] !== "")) {
    if (range[1] === "") first = Math.max(0, facts.size - Number(range[2]));
    else first = Number(range[1]);
    if (range[1] !== "" && range[2] !== "") last = Math.min(last, Number(range[2]));
    if (first > last) {
      answer.writeHead(416, { "Content-Range": `bytes */${facts.size}` });
      answer.end();
      return;
    }
    headers["Content-Range"] = `bytes ${first}-${last}/${facts.size}`;
  }
  headers["Content-Length"] = last - first + 1;
  answer.writeHead("Content-Range" in headers ? 206 : 200, headers);
  if (request.method === "HEAD" || last < first) {
    answer.end();
    return;
  }
  createReadStream(file, { start: first, end: last }).on("error", () => answer.destroy()).pipe(answer);
}

const server = createServer((request, answer) => {
  // Memory shared between threads needs the first two; a build changes the files, so nothing is
  // kept from the last one
  answer.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  answer.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
  answer.setHeader("Cache-Control", "no-store");
  // Another name for this machine in the address is another site's page asking
  if (request.headers.host !== `127.0.0.1:${server.address().port}`) {
    answer.writeHead(403);
    answer.end();
    return;
  }
  let path;
  try {
    path = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
  } catch {
    answer.writeHead(400);
    answer.end();
    return;
  }
  if (path.startsWith(`/adam/${word}/`)) {
    linked(path.slice(word.length + 7), request, answer).catch(() => answer.destroy());
  } else {
    give(path, request, answer);
  }
});

// A program keeps its port from one start to the next, so what it stored in the browser is still
// its own; a second one running beside it takes any free port and a place of its own
let place = mark.slice(0, 16);
server.once("error", () => {
  place += "-" + process.pid;
  server.listen(0, "127.0.0.1");
});
server.on("listening", () => {
  const wanted = {
    url: `http://127.0.0.1:${server.address().port}/?adam-run=${word}`,
    data: passing ?? join(dirname(process.execPath), "data", "programs", place),
    title: basename(PROGRAM, extname(PROGRAM)),
    quiet: process.env[QUIET_VARIABLE] !== undefined,
  };
  const env = { ...process.env, [WINDOW_VARIABLE]: JSON.stringify(wanted), ELECTRON_NO_ATTACH_CONSOLE: "1" };
  delete env[NODE_VARIABLE];
  // not in the program's folder: a process keeps the one it stands in
  window = spawn(process.execPath, [], { env, cwd: dirname(process.execPath), stdio: ["ignore", "ignore", "ignore", "ipc"] });
  window.on("error", (error) => {
    say(`The program's window did not start: ${error.message}`);
    end(1);
  });
  // Why it could not go on, when it is not the program's own end
  window.on("message", (why) => {
    say(why);
    end(1);
  });
  // Closed by its user: that ends with 0. Any other end is the browser's own fall, and the program's
  // last words went with it: never told as a good end
  window.on("exit", (code, signal) => {
    if (ending) return;
    if (code === 0) {
      end(0);
      return;
    }
    say(`The program's window ended by itself: ${signal ?? "exit code " + code}`);
    end(1);
  });
});
server.listen(PORT_FIRST + parseInt(mark.slice(16, 24), 16) % PORT_COUNT, "127.0.0.1");

// adam ended before the program did (the editor's Stop, a task manager): nobody is there for
// its text any more. On Windows the number stays that of the process that is gone, elsewhere it
// becomes another's
const starter = process.ppid;
setInterval(() => {
  try {
    if (process.ppid === starter) process.kill(starter, 0);
    else end(INTERRUPTED);
  } catch (error) {
    if (error.code === "ESRCH") end(INTERRUPTED);
  }
}, STARTER_LOOK).unref();

process.on("SIGINT", () => end(INTERRUPTED));
process.on("SIGTERM", () => end(INTERRUPTED));
process.on("SIGHUP", () => end(INTERRUPTED));

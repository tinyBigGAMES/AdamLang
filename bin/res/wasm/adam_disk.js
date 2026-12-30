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
  adam_disk.js - The files of a wasm64 program (System.IO)

  Written after adam_host.js into a script whose program reads or writes a
  file. A path is one of four things:
    http://site/game/hero.png   a file beside the program ($P:), read only.
                                It comes by pieces, each asked for as it is
                                read (a Range request); a server that gives
                                none sends the file whole, which is kept
                                while it is open. In Node it is on the disk
    /saves/one.txt              the program's own, in the browser's private
                                storage: kept between visits, seen by no
                                other program, not by the person either
    picked://1/photo.png        a file the person chose, read only, until the
                                program ends
    C:/photo.png                the computer's disk, which no page reaches:
                                nothing is there
  The private storage is a worker's: only there a file is read and written in
  place. It has one open handle a file, however many opens there are; a file
  is closed at the end of its last one. /tmp is emptied by the first page
  that has the program open.

  A job that cannot be done throws { code }, C's number for the reason.
*******************************************************************************/

// The worker, a script of its own: it uses nothing from outside itself
function adamDiskWork() {
  const NOT_THERE = 2;
  const BUSY = 16;
  const EXISTS = 17;
  const NO_FOLDER = 20;
  const IS_FOLDER = 21;
  const FULL = 28;
  const CODES = { "NotFoundError": NOT_THERE, "TypeMismatchError": NO_FOLDER, "NoModificationAllowedError": BUSY,
    "QuotaExceededError": FULL, "InvalidModificationError": 39, "SecurityError": 13, "NotAllowedError": 13, "TypeError": 22 };
  // System.Runtime's ADAM_FILE_*
  const READ = 0;
  const WRITE = 1;
  const READ_WRITE = 2;
  const CREATE_NEW = 4;
  // The most bytes copied at once
  const PART = 4194304;
  // The open files by their path; the same by the number of each open; what lets a lock go, by its
  const files = new Map();
  const opens = new Map();
  const locks = new Map();
  let root = null;
  let program = "";
  let turn = Promise.resolve();

  const fail = (code) => { throw { code }; };
  const nameOf = (path) => path[path.length - 1];

  async function folderOf(path) {
    let folder = root;
    for (const name of path.slice(0, -1)) folder = await folder.getDirectoryHandle(name);
    return folder;
  }

  // What stands at `path`, null where there is nothing
  async function find(path) {
    if (path.length === 0) return root;
    try {
      const folder = await folderOf(path);
      try {
        return await folder.getFileHandle(nameOf(path));
      } catch (error) {
        if (error.name !== "TypeMismatchError") throw error;
        return await folder.getDirectoryHandle(nameOf(path));
      }
    } catch (error) {
      if (error.name === "NotFoundError" || error.name === "TypeMismatchError") return null;
      throw error;
    }
  }

  async function findFile(path) {
    const found = await find(path);
    if (found === null) fail(NOT_THERE);
    if (found.kind !== "file") fail(IS_FOLDER);
    return found;
  }

  // Many pages may have a file open at once, as many programs may; a browser that does not know
  // the word keeps it for one
  const accessOf = (handle) => handle.createSyncAccessHandle({ mode: "readwrite-unsafe" });

  async function make(path) {
    if (path.length === 0) fail(IS_FOLDER);
    return (await folderOf(path)).getFileHandle(nameOf(path), { create: true });
  }

  // The file itself as it is now, what was written to it included
  async function fileOf(path) {
    const found = await findFile(path);
    files.get(path.join("/"))?.access.flush();
    return found.getFile();
  }

  // `file`'s bytes in a new file at `path`, or in place of the one there
  async function fill(path, file) {
    if (files.has(path.join("/"))) fail(BUSY);
    const access = await accessOf(await make(path));
    try {
      access.truncate(0);
      for (let at = 0; at < file.size; at += PART) {
        const bytes = new Uint8Array(await file.slice(at, at + PART).arrayBuffer());
        if (access.write(bytes, { at }) < bytes.length) fail(FULL);
      }
    } finally {
      access.close();
    }
  }

  async function copyFolder(from, to) {
    await (await folderOf(to)).getDirectoryHandle(nameOf(to), { create: true });
    for await (const [name, handle] of (await find(from)).entries()) {
      if (handle.kind === "file") await fill([...to, name], await fileOf([...from, name]));
      else await copyFolder([...from, name], [...to, name]);
    }
  }

  const within = (path, folder) => folder.every((name, index) => name === path[index]);
  const openIn = (folder) => [...files.keys()].some((key) => within(key.split("/"), folder));

  // What is at `path`, which has to be a folder or a file as `folder` says
  async function findKind(path, folder) {
    const found = await find(path);
    if (found === null) fail(NOT_THERE);
    if (folder !== (found.kind !== "file")) fail(folder ? NO_FOLDER : IS_FOLDER);
    if (path.length === 0 || openIn(path)) fail(BUSY);
    return found;
  }

  const jobs = {
    start: async ({ name }) => {
      program = name;
      const all = await (await navigator.storage.getDirectory()).getDirectoryHandle("adam", { create: true });
      root = await all.getDirectoryHandle(name, { create: true });
      const passing = `adam/${name}//tmp`;
      await navigator.locks.request(passing, { ifAvailable: true }, async (first) => {
        if (first !== null) await root.removeEntry("tmp", { recursive: true }).catch(() => {});
      });
      navigator.locks.request(passing, { mode: "shared" }, () => new Promise(() => {}));
      await root.getDirectoryHandle("tmp", { create: true });
    },
    open: async ({ path, number, mode }) => {
      const key = path.join("/");
      const found = await find(path);
      if (found !== null && mode >= CREATE_NEW) fail(EXISTS);
      if (found !== null && found.kind !== "file") fail(IS_FOLDER);
      if (found === null && (mode === READ || mode === READ_WRITE)) fail(NOT_THERE);
      let file = files.get(key);
      if (file === undefined) {
        file = { key, access: await accessOf(found ?? await make(path)), count: 0 };
        files.set(key, file);
      }
      file.count += 1;
      opens.set(number, file);
      if (mode === WRITE) file.access.truncate(0);
    },
    close: ({ number }) => {
      const file = opens.get(number);
      opens.delete(number);
      file.count -= 1;
      if (file.count > 0) return;
      files.delete(file.key);
      file.access.close();
    },
    read: ({ number, at, count }) => {
      const bytes = new Uint8Array(count);
      return bytes.subarray(0, opens.get(number).access.read(bytes, { at }));
    },
    // The place after what was written; `at` below 0: at the file's end
    write: ({ number, at, bytes }) => {
      const { access } = opens.get(number);
      const place = at < 0 ? access.getSize() : at;
      const count = access.write(bytes, { at: place });
      if (count === 0 && bytes.length > 0) fail(FULL);
      return place + count;
    },
    size: ({ number }) => opens.get(number).access.getSize(),
    resize: ({ number, size }) => opens.get(number).access.truncate(size),
    // -1 nothing, -2 a folder, else a file's size
    kind: async ({ path }) => {
      const found = await find(path);
      if (found === null) return -1;
      if (found.kind !== "file") return -2;
      const file = files.get(path.join("/"));
      return file !== undefined ? file.access.getSize() : (await found.getFile()).size;
    },
    time: async ({ path }) => (await fileOf(path)).lastModified,
    whole: ({ path }) => fileOf(path),
    list: async ({ path, which }) => {
      const found = await find(path);
      if (found === null) fail(NOT_THERE);
      if (found.kind === "file") fail(NO_FOLDER);
      const names = [];
      for await (const [name, handle] of found.entries()) if (which === "" || handle.kind === which) names.push(name);
      return names;
    },
    folder: async ({ path }) => {
      if (await find(path) !== null) fail(EXISTS);
      await (await folderOf(path)).getDirectoryHandle(nameOf(path), { create: true });
    },
    remove: async ({ path, folder, all }) => {
      await findKind(path, folder);
      await (await folderOf(path)).removeEntry(nameOf(path), { recursive: all });
    },
    move: async ({ path, to, over, folder }) => {
      const found = await findKind(path, folder);
      if (folder && within(to, path)) fail(EXISTS);
      const there = await find(to);
      if (there !== null && there.kind !== "file") fail(IS_FOLDER);
      if (there !== null && !over) fail(EXISTS);
      if (path.join("/") === to.join("/")) return;
      if (openIn(to)) fail(BUSY);
      const target = await folderOf(to);
      if (folder) {
        try {
          await copyFolder(path, to);
        } catch (error) {
          await target.removeEntry(nameOf(to), { recursive: true }).catch(() => {});
          throw error;
        }
      } else if (typeof found.move === "function") {
        await found.move(target, nameOf(to));
        return;
      } else await fill(to, await found.getFile());
      await (await folderOf(path)).removeEntry(nameOf(path), { recursive: folder });
    },
    copy: async ({ path, to, over }) => {
      const file = await fileOf(path);
      const there = await find(to);
      if (there !== null && there.kind !== "file") fail(IS_FOLDER);
      if (there !== null && !over) fail(EXISTS);
      if (path.join("/") === to.join("/")) fail(BUSY);
      await fill(to, file);
    },
    sync: async ({ path }) => {
      await findFile(path);
      files.get(path.join("/"))?.access.flush();
    },
    // 1 when the lock is got, 0 while another has it
    lock: ({ path, number, alone }) => new Promise((tell, stop) => {
      navigator.locks.request(`adam/${program}/${path.join("/")}`, { mode: alone ? "exclusive" : "shared", ifAvailable: true },
        (lock) => {
          tell(lock === null ? 0 : 1);
          return lock === null ? null : new Promise((free) => { locks.set(number, free); });
        }).catch(stop);
    }),
    free: ({ number }) => {
      locks.get(number)?.();
      locks.delete(number);
    },
  };

  // One job after another, in the order they came
  onmessage = ({ data }) => {
    turn = turn.then(async () => {
      let value = null;
      let code = 0;
      try {
        value = await jobs[data.job](data);
      } catch (error) {
        code = error instanceof Error || error instanceof DOMException ? CODES[error.name] ?? 5 : error.code;
      }
      if (data.answer > 0) postMessage({ answer: data.answer, value, code }, value instanceof Uint8Array ? [value.buffer] : []);
    });
  };
}

// The files of the program whose shell this is
export function adamDisk(shell) {
  const NOT_THERE = 2;
  const FAULT = 5;
  const BAD_FILE = 9;
  const DENIED = 13;
  const NO_FOLDER = 20;
  const IS_FOLDER = 21;
  const READ_ONLY = 30;
  // System.Runtime's ADAM_FILE_*
  const READ = 0;
  const WRITE = 1;
  const APPEND = 3;
  const CREATE_NEW = 4;
  // The bytes a piece has, how many of a file are kept, the most one read or write moves
  const PIECE = 262144;
  const PIECES = 16;
  const MOST = 8388608;
  // How long the browser has to begin reading a file given to the person
  const GIVEN = 60000;
  const ADDRESS = /^(?:https?|file):\/\/[^/]*/i;
  const PICKED = "picked://";
  // (by its name after the point: what of the shell is named so stays in the script)
  const base = shell.base;
  const onDisk = base.protocol === "file:";
  const encoder = new TextEncoder();

  const fail = (code) => { throw { code }; };

  // ----- What a path means -----

  // The parts of `text`, "." and ".." folded, a ".." at the top staying there
  function parts(text) {
    const kept = [];
    for (const part of text.split("/")) {
      if (part === "..") kept.pop();
      else if (part !== "" && part !== ".") kept.push(part);
    }
    return kept;
  }

  function folded(text) {
    if (text.startsWith(PICKED)) return text;
    const site = ADDRESS.exec(text);
    if (site === null) return "/" + parts(text).join("/");
    return [site[0], ...parts(text.slice(site[0].length))].join("/");
  }

  // An address as a person reads it
  function plain(text) {
    try {
      return decodeURIComponent(text);
    } catch {
      return text;
    }
  }

  // The program's folder, the working one
  const program = folded(`${base.protocol}//${base.host}${plain(new URL(".", base).pathname)}`);
  let working = "/";

  const rooted = (text) => text.startsWith("/") || text.startsWith(PICKED) || ADDRESS.test(text);

  // System.IO's ResolvePath: "" for no path
  function full(text, from) {
    let path = text.trim();
    let start = from;
    const prefix = /^\$([RPDS]):/i.exec(path)?.[1].toUpperCase();
    if (prefix === "R") return "";
    if (prefix !== undefined) path = path.slice(3).trim();
    if (path === "") return "";
    if (prefix === "P") start = program;
    if (prefix === "D") start = "";
    path = path.replaceAll("\\", "/");
    start = start.replaceAll("\\", "/");
    if (!rooted(path) && start !== "") path = `${start}/${path}`;
    if (!rooted(path)) path = `${working}/${path}`;
    return folded(path);
  }

  // { file } chosen by the person, { url } beside the program, { own } the private storage's
  // parts; {} where nothing can be
  function where(text) {
    const path = full(text, "");
    if (path === "") return {};
    if (path.startsWith(PICKED)) return { file: picked.get(path) };
    const site = ADDRESS.exec(path);
    if (site !== null) {
      const url = new URL(`${site[0]}/${parts(path.slice(site[0].length)).map(encodeURIComponent).join("/")}`);
      return url.protocol === base.protocol && url.host === base.host ? { url, folder: path === program } : {};
    }
    const own = parts(path);
    return /^[a-z]:$/i.test(own[0] ?? "") ? {} : { own };
  }

  // ----- The private storage -----

  const asked = new Map();
  let last = 0;
  // null: not begun; false: there is none
  let worker = null;

  function lost() {
    if (worker) worker.terminate();
    worker = false;
    for (const { stop } of asked.values()) stop({ code: DENIED });
    asked.clear();
  }

  // A job nobody waits for has the answer 0
  function send(job, facts, moved, answer) {
    if (worker) worker.postMessage({ ...facts, job, answer }, moved);
  }

  function ask(job, facts, moved = []) {
    if (worker === null) begin();
    if (worker === false) return Promise.reject({ code: DENIED });
    return new Promise((go, stop) => {
      last += 1;
      asked.set(last, { go, stop });
      send(job, facts, moved, last);
    });
  }

  function begin() {
    if (globalThis.navigator?.storage?.getDirectory === undefined || typeof Worker === "undefined") {
      worker = false;
      return;
    }
    const script = URL.createObjectURL(new Blob([`(${adamDiskWork})();`], { type: "text/javascript" }));
    worker = new Worker(script);
    worker.onerror = lost;
    worker.onmessage = ({ data }) => {
      const { go, stop } = asked.get(data.answer);
      asked.delete(data.answer);
      if (data.code === 0) go(data.value);
      else stop({ code: data.code });
    };
    // a browser that keeps nothing for the page says so here
    ask("start", { name: shell.args[0] }).then(() => URL.revokeObjectURL(script), lost);
  }

  // ----- Beside the program -----

  // What is known of the files that are open and of the last one asked for, by their address
  const known = new Map();
  let resting = null;

  // One nobody has open stays until another is asked for: a program looks whether it is there,
  // then opens it
  function rest(file) {
    if (file.opens > 0 || resting === file) return;
    if (resting !== null && resting.opens === 0) known.delete(resting.url.href);
    resting = file;
  }

  async function fetched(url, headers) {
    try {
      return await fetch(url, { headers });
    } catch {
      return fail(FAULT);
    }
  }

  async function bodyOf(answer) {
    try {
      return new Uint8Array(await answer.arrayBuffer());
    } catch {
      return fail(FAULT);
    }
  }

  // The size of the file `answer` has a piece of; null when it is no such answer (one that is
  // packed has a piece of something else)
  function totalOf(answer) {
    if (answer.status !== 206 || (answer.headers.get("Content-Encoding") ?? "identity") !== "identity") return null;
    const total = /\/(\d+)$/.exec(answer.headers.get("Content-Range") ?? "");
    return total === null ? null : Number(total[1]);
  }

  const markOf = (answer) => answer.headers.get("ETag") ?? answer.headers.get("Last-Modified") ?? "";

  // The file at `url` as a server gives it, null when there is none
  async function served(url) {
    let answer = await fetched(url, { "Range": `bytes=0-${PIECE - 1}` });
    let size = totalOf(answer);
    // an empty file has no piece to give
    if (size === null && (answer.status === 206 || answer.status === 416)) answer = await fetched(url, {});
    if (answer.status === 404 || answer.status === 410) return null;
    if (!answer.ok) fail(answer.status === 401 || answer.status === 403 ? DENIED : FAULT);
    const mark = markOf(answer);
    const time = Date.parse(answer.headers.get("Last-Modified") ?? "");
    const start = await bodyOf(answer);
    // all of it, from a server that gives no pieces
    let whole = null;
    if (size === null) {
      whole = start;
      size = start.length;
    } else if (start.length !== Math.min(PIECE, size)) fail(FAULT);
    const pieces = new Map([[0, start]]);

    // `count` bytes from `at`, which the file has
    async function piece(at, count) {
      const part = await fetched(url, { "Range": `bytes=${at}-${at + count - 1}` });
      if (!part.ok) fail(FAULT);
      const total = totalOf(part);
      const bytes = await bodyOf(part);
      // another file stands there since: its bytes are none of this one's
      if ((total ?? bytes.length) !== size || markOf(part) !== mark) fail(FAULT);
      if (total === null) {
        whole = bytes;
        return whole.subarray(at, at + count);
      }
      if (bytes.length !== count) fail(FAULT);
      return bytes;
    }

    return {
      url, size, time: Number.isNaN(time) ? -1 : time, opens: 0,
      read: async (at, count) => {
        if (whole !== null) return whole.subarray(at, at + count);
        const index = Math.floor(at / PIECE);
        const from = index * PIECE;
        let bytes = pieces.get(index);
        if (bytes === undefined) {
          // much at once goes straight to who asked
          if (count > PIECE) return piece(at, count);
          const room = Math.min(PIECE, size - from);
          bytes = await piece(from, room);
        }
        // the one used last is the last to go
        pieces.delete(index);
        pieces.set(index, bytes);
        if (pieces.size > PIECES) pieces.delete(pieces.keys().next().value);
        return bytes.subarray(at - from, at - from + count);
      },
      close: () => {},
    };
  }

  // The same in Node, from the disk
  async function stored(url) {
    const { open } = await import("node:fs/promises");
    let handle = null;
    let facts = null;
    try {
      handle = await open(url, "r");
      facts = await handle.stat();
    } catch (error) {
      if (handle !== null) await handle.close();
      if (error.code === "ENOENT" || error.code === "ENOTDIR") return null;
      return fail(error.code === "EISDIR" ? IS_FOLDER : DENIED);
    }
    if (!facts.isFile()) {
      await handle.close();
      return fail(IS_FOLDER);
    }
    return {
      url, size: facts.size, time: facts.mtimeMs, opens: 0,
      read: async (at, count) => {
        const bytes = new Uint8Array(count);
        const { bytesRead } = await handle.read(bytes, 0, count, at);
        return bytes.subarray(0, bytesRead);
      },
      close: () => { handle.close(); },
    };
  }

  // The file at `url`, null when there is none
  async function beside(url) {
    if (onDisk) return stored(url);
    let file = known.get(url.href);
    if (file === undefined) {
      file = await served(url);
      if (file === null) return null;
      known.set(url.href, file);
    }
    rest(file);
    return file;
  }

  // ----- The person's own -----

  const picked = new Map();
  let picks = 0;

  const chosen = (file) => ({
    url: null, size: file.size, time: file.lastModified, opens: 0,
    read: async (at, count) => new Uint8Array(await file.slice(at, at + count).arrayBuffer()),
    close: () => {},
  });

  // The file at a place that is read alone, null when there is none
  async function source(place) {
    if (place.folder) fail(IS_FOLDER);
    if (place.file !== undefined) return chosen(place.file);
    return place.url !== undefined ? beside(place.url) : null;
  }

  // What `look` gives of the file at that place, let go of again; `none` when it is not there
  async function glance(place, none, look) {
    const file = await source(place);
    if (file === null) return none;
    if (onDisk) file.close();
    return look(file);
  }

  // The private storage's parts of `text`, where something is to change
  function owned(text) {
    const { own, url, file } = where(text);
    if (own === undefined) fail(url !== undefined || file !== undefined ? READ_ONLY : NOT_THERE);
    return own;
  }

  // ----- Open files -----

  // By number: { from: what it is read from, null for the private storage's, mode, at, lock }
  const opens = new Map();
  let numbers = 0;

  function opened(number) {
    const file = opens.get(number);
    if (file === undefined) fail(BAD_FILE);
    return file;
  }

  // What a job gave that is no number: its bytes, taken by who asked for it next
  let kept = new Uint8Array(0);

  const disk = {
    full,
    program: () => program,
    kept: () => kept,
    keep: (text) => {
      kept = encoder.encode(text);
      return kept.length;
    },
    keepAll: (texts) => disk.keep(texts.map((text) => text + "\0").join("")),

    open: async (text, mode) => {
      const place = where(text);
      numbers += 1;
      const number = numbers;
      if (place.own !== undefined) {
        await ask("open", { path: place.own, number, mode });
        opens.set(number, { from: null, mode, at: 0, lock: null });
        return number;
      }
      if (mode !== READ) owned(text);
      const from = await source(place);
      if (from === null) fail(NOT_THERE);
      from.opens += 1;
      opens.set(number, { from, mode, at: 0, lock: null });
      return number;
    },

    close: (number) => {
      const file = opens.get(number);
      if (file === undefined) return;
      opens.delete(number);
      const { from } = file;
      if (from === null) {
        send("close", { number }, [], 0);
        return;
      }
      from.opens -= 1;
      from.close();
      if (from.url !== null && !onDisk) rest(from);
    },

    read: async (number, room) => {
      const file = opened(number);
      if (file.mode === WRITE || file.mode === APPEND || file.mode === CREATE_NEW) fail(BAD_FILE);
      const { from, at } = file;
      let count = Math.min(room, MOST);
      if (from !== null) count = Math.min(count, from.size - at);
      if (count <= 0) return new Uint8Array(0);
      const bytes = await (from !== null ? from.read(at, count) : ask("read", { number, at, count }));
      file.at = at + bytes.length;
      return bytes;
    },

    // How many of `bytes` were written
    write: async (number, bytes) => {
      const file = opened(number);
      if (file.mode === READ) fail(BAD_FILE);
      // the memory they are in moves on: the worker is given a copy
      const some = bytes.slice(0, MOST);
      const count = some.length;
      const { at } = file;
      const atEnd = file.mode === APPEND;
      const after = await ask("write", { number, at: atEnd ? -1 : at, bytes: some }, [some.buffer]);
      file.at = after;
      return atEnd ? count : after - at;
    },

    size: async (number) => {
      const { from } = opened(number);
      return from !== null ? from.size : ask("size", { number });
    },

    resize: async (number, size) => {
      if (opened(number).mode === READ) fail(BAD_FILE);
      await ask("resize", { number, size });
    },

    // The place of an open file, moved to `at` when that is one; -1 when none is open there
    place: (number, at) => {
      const file = opens.get(number);
      if (file === undefined) return -1;
      if (at >= 0) file.at = at;
      return file.at;
    },

    // -1 nothing, -2 a folder, else a file's size
    kind: async (text) => {
      const place = where(text);
      if (place.folder) return -2;
      try {
        if (place.own !== undefined) return await ask("kind", { path: place.own });
        return await glance(place, -1, (file) => file.size);
      } catch (error) {
        return error.code === IS_FOLDER ? -2 : -1;
      }
    },

    // When a file was written last, in milliseconds since 1970
    time: async (text) => {
      const place = where(text);
      const time = place.own !== undefined ? await ask("time", { path: place.own }) : await glance(place, -1, (file) => file.time);
      return time >= 0 ? time : fail(NOT_THERE);
    },

    // The names in a folder: every one (""), or its files' ("file"), its folders' ("directory")
    list: async (text, which) => {
      const place = where(text);
      if (place.own !== undefined) return ask("list", { path: place.own, which });
      if (place.url === undefined) return fail(NOT_THERE);
      // no web server says what a folder holds
      if (!onDisk) return fail(DENIED);
      const { readdir } = await import("node:fs/promises");
      const found = await readdir(place.url, { withFileTypes: true }).catch(() => fail(NO_FOLDER));
      return found.filter((each) => which === "" || (which === "file" ? each.isFile() : each.isDirectory())).map((each) => each.name);
    },

    // A folder made; a file or a folder taken away, moved; a file put on the disk itself, copied
    folder: async (text) => ask("folder", { path: owned(text) }),
    remove: async (text, folder, all) => ask("remove", { path: owned(text), folder, all }),
    move: async (text, to, over, folder) => ask("move", { path: owned(text), to: owned(to), over, folder }),
    sync: async (text) => ask("sync", { path: owned(text) }),
    copy: async (text, to, over) => {
      const target = owned(to);
      const { own } = where(text);
      if (own !== undefined) {
        await ask("copy", { path: own, to: target, over });
        return;
      }
      const source = await disk.open(text, READ);
      try {
        const copy = await disk.open(to, over ? WRITE : CREATE_NEW);
        try {
          for (;;) {
            const bytes = await disk.read(source, MOST);
            if (bytes.length === 0) break;
            for (let at = 0; at < bytes.length;) at += await disk.write(copy, bytes.subarray(at));
          }
        } finally {
          disk.close(copy);
        }
      } finally {
        disk.close(source);
      }
    },

    // The working folder changed
    go: async (text) => {
      const path = full(text, "");
      const kind = path === "" ? -1 : await disk.kind(path);
      if (kind !== -2) fail(kind === -1 ? NOT_THERE : NO_FOLDER);
      working = path;
    },

    // A lock's file, made when it is missing: the lock's number
    lockOpen: async (text) => {
      const lock = owned(text);
      const kind = await ask("kind", { path: lock });
      if (kind === -2) fail(IS_FOLDER);
      if (kind === -1) disk.close(await disk.open(text, APPEND));
      numbers += 1;
      opens.set(numbers, { from: null, mode: READ, at: 0, lock });
      return numbers;
    },
    lockTry: async (number, alone) => ask("lock", { number, path: opened(number).lock, alone }),
    lockEnd: (number) => {
      if (opens.delete(number)) send("free", { number }, [], 0);
    },

    // The file `text` names, whole, for the page
    whole: async (text) => {
      const { own, url, file } = where(text);
      if (file !== undefined) return file;
      if (own !== undefined) return ask("whole", { path: own });
      if (url === undefined) return fail(NOT_THERE);
      const answer = await fetched(url, {});
      if (!answer.ok) fail(answer.status === 404 ? NOT_THERE : FAULT);
      return answer.blob();
    },

    // The paths of the files the person chose, none when they chose none. A browser asks only
    // soon after a click or a key: without one the question waits for the next
    pick: (kinds, many) => new Promise((tell) => {
      if (globalThis.document === undefined) {
        tell([]);
        return;
      }
      const input = document.createElement("input");
      input.type = "file";
      input.accept = kinds;
      input.multiple = many;
      input.addEventListener("change", () => tell([...input.files].map((file) => {
        picks += 1;
        const path = `${PICKED}${picks}/${file.name}`;
        picked.set(path, file);
        return path;
      })));
      input.addEventListener("cancel", () => tell([]));
      if (navigator.userActivation?.isActive !== false) {
        input.click();
        return;
      }
      const now = () => {
        removeEventListener("pointerup", now, true);
        removeEventListener("keydown", now, true);
        input.click();
      };
      addEventListener("pointerup", now, true);
      addEventListener("keydown", now, true);
    }),

    // A file given to the person, among their downloads by the name `name`
    give: async (text, name) => {
      if (globalThis.document === undefined) fail(DENIED);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(await disk.whole(text));
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), GIVEN);
    },
  };
  return disk;
}

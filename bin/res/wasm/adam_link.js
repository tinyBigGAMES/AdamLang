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
  adam_link.js - What joins a program's page to the terminal of adam build -r

  Given to the page by adam_run.js alone, never written beside a program.
  The program's text goes out through a worker: it leaves the page at once,
  also while the program computes and gives the page no time of its own.
*******************************************************************************/

const HERE = new URL(".", import.meta.url).href;

// The worker: what the page gives it, sent in order, one request at a time, everything that
// came meanwhile in the next one
const SENDER = `
  const parts = [];
  let code = null;
  let busy = false;
  async function send() {
    if (busy) return;
    busy = true;
    while (parts.length > 0) {
      const body = new Blob(parts.splice(0));
      const answer = await fetch("${HERE}out", { method: "POST", body });
      postMessage(await answer.json());
    }
    if (code !== null) await fetch("${HERE}end", { method: "POST", body: String(code) });
    busy = false;
  }
  onmessage = ({ data }) => {
    if (typeof data === "number") {
      code = data;
    } else {
      const head = new DataView(new ArrayBuffer(5));
      head.setUint8(0, data.file);
      head.setUint32(1, data.bytes.length, true);
      parts.push(head.buffer, data.bytes);
    }
    send();
  };
`;

export async function adamLink() {
  const start = await (await fetch(HERE + "start")).json();
  let size = start.size;
  const sender = new Worker(URL.createObjectURL(new Blob([SENDER], { type: "text/javascript" })));
  sender.onmessage = ({ data }) => { size = data; };
  return {
    args: start.args,
    terminals: start.terminals,
    columns: () => size.columns,
    rows: () => size.rows,
    write: (file, bytes) => sender.postMessage({ file, bytes }),
    end: (code) => sender.postMessage(code),
    input: (adamInput) => adamInput(async (came, ended) => {
      try {
        // Posted, so no worker of the page's takes it for a file to keep: it may never end
        const reader = (await fetch(HERE + "input", { method: "POST" })).body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          came(value);
        }
      } catch {
        // the terminal is gone: its end, as any other
      }
      ended();
    }),
    keys(on, input) {
      if (start.terminals[0] === 0) return false;
      fetch(HERE + "keys", { method: "POST", body: on ? "1" : "0" });
      input.begin();
      return true;
    },
  };
}

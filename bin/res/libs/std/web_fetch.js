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
  web_fetch.js - the page's side of System.Web.Fetch.Ext: a request put
  together, sent, and its whole answer kept.
*******************************************************************************/

export const FetchSetup = (url) => ({ url, method: "", headers: new Headers(), body: undefined, seconds: 0, progress: null });
export const FetchMethod = (setup, method) => { setup.method = method; };
export const FetchHeader = (setup, name, value) => { setup.headers.set(name, value); };
export const FetchBody = (setup, text) => { setup.body = text; };
// `bytes` are the program's own memory: the request has a copy
export const FetchBytesBody = (setup, bytes) => { setup.body = bytes.slice(); };
export const FetchTimeout = (setup, seconds) => { setup.seconds = seconds; };
export const FetchProgress = (setup, act) => { setup.progress = act; };

async function bytesOf(answer, act) {
  if (act === null || answer.body === null) return new Uint8Array(await answer.arrayBuffer());
  // packed on its way, the length it says is not the one that comes
  const total = answer.headers.has("Content-Encoding") ? 0 : Number(answer.headers.get("Content-Length") ?? 0);
  const parts = [];
  let got = 0;
  for await (const part of answer.body) {
    parts.push(part);
    got += part.length;
    act(BigInt(got), BigInt(total));
  }
  const all = new Uint8Array(got);
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}

const failed = (url, fault) => ({ ok: false, status: 0, fault, url, headers: new Headers(), bytes: new Uint8Array(0) });

async function send(setup) {
  let answer;
  let bytes;
  // what the program's own handler raises is the program's, not the network's
  let raised = null;
  const act = setup.progress === null ? null : (got, total) => {
    try { setup.progress(got, total); } catch (error) { raised = { error }; throw error; }
  };
  try {
    answer = await fetch(setup.url, {
      method: setup.method !== "" ? setup.method : setup.body === undefined ? "GET" : "POST",
      headers: setup.headers,
      body: setup.body,
      signal: setup.seconds > 0 ? AbortSignal.timeout(setup.seconds * 1000) : undefined,
    });
    bytes = await bytesOf(answer, act);
  } catch (error) {
    if (raised !== null) throw raised.error;
    if (error.name === "TimeoutError") return failed(setup.url, `no whole answer came in ${setup.seconds} seconds`);
    // the browser tells a page no more than that
    if (answer === undefined && error.message === "Failed to fetch") {
      return failed(setup.url, "no answer came: the server cannot be reached, or does not let this page read it");
    }
    return failed(setup.url, error.message);
  }
  const fault = answer.ok ? "" : answer.status === 404 ? "there is no such file" : `the server answered ${answer.status}`;
  return { ok: answer.ok, status: answer.status, fault, url: answer.url, headers: answer.headers, bytes };
}

export async function FetchSend(setup) { return send(setup); }
// Not waited for: the answer is told to `act`
export const FetchStart = (setup, act) => { send(setup).then((answer) => { act(answer); }); };

export const FetchOK = (answer) => answer !== null && answer.ok;
export const FetchStatus = (answer) => answer?.status ?? 0;
export const FetchFault = (answer) => (answer === null ? "nothing was asked for" : answer.fault);
export const FetchURL = (answer) => answer?.url ?? "";
export const FetchAnswerHeader = (answer, name) => answer?.headers.get(name) ?? "";
export const FetchText = (answer) => (answer === null ? "" : new TextDecoder().decode(answer.bytes));
export const FetchBytes = (answer) => answer?.bytes ?? new Uint8Array(0);
export const FetchJSON = (answer) => JSON.parse(FetchText(answer));

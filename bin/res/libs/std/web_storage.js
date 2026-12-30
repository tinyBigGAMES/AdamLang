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
  web_storage.js - the page's side of System.Web.Storage.Ext: the browser's
  localStorage. Every program of a site shares that one, so a program's own
  keys begin with its name.
*******************************************************************************/

// null where a person's settings keep a page from storing anything
function place() {
  try { return localStorage; } catch { return null; }
}

export function StorePut(key, value) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}
export const StoreHas = (key) => (place()?.getItem(key) ?? null) !== null;
export const StoreGet = (key) => place()?.getItem(key) ?? "";
export const StoreRemove = (key) => { place()?.removeItem(key); };

const keysOf = (beginning) =>
  Object.keys(place() ?? {}).filter((key) => key.startsWith(beginning)).map((key) => key.slice(beginning.length)).sort();
export const StoreKeys = (beginning) => keysOf(beginning);
export const StoreClear = (beginning) => { for (const key of keysOf(beginning)) place().removeItem(beginning + key); };

export function StoreReady(key) {
  if (!StorePut(key, "")) return false;
  StoreRemove(key);
  return true;
}

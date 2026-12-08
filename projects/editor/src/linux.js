/*
  Adam™ Programming Language

  Copyright © 2026-present tinyBigGAMES™ LLC
  All Rights Reserved.

  https://adamlang.org

  SPDX-License-Identifier: MPL-2.0

  This Source Code Form is subject to the terms of the
  Mozilla Public License, v. 2.0. If a copy of the MPL
  was not distributed with this file, You can obtain one
  at https://mozilla.org/MPL/2.0/.

  ---

  Adam Editor - the linux host's own parts (renderer).

  The window's code keys paths the Windows way (case-blind, '\' separated),
  writes file URIs for drive paths and runs / debugs the Windows target. On
  a linux host these routines stand in, beside the Windows lines, which stay
  as they were and run only on Windows; each caller picks with AdamLinux.on.
  A linux path keeps its case and its '/' separators, and a linux file name
  may hold a '\'.

  on          true on a linux host (window.host.platform from preload.js)
  TRIPLE      the linux host's own target: the drop-down's default, and the
              only target whose programs it runs and debugs
  key         a path's key: the path itself
  revealKey   key with no trailing '/' (the root '/' stays '/')
  isUnder     AKey is ARoot or a path inside it
  isInside    AKey is a path inside ARoot (not ARoot itself)
  namesBelow  the names from ARoot down to AKey: /a/b/c under /a -> [b, c]
  samePath    one file: the same path, case and all
  pathToUri   the file:// URI of a path, byte for byte as adam's PathToURI
              writes it (Adam.LSP.URI): the path's own bytes (a name may
              hold a backslash), its leading '/' completing file://, every
              byte outside RFC 3986's unreserved set, '/' and ':' as
              upper-case %XX (/home/u/a b.adam -> file:///home/u/a%20b.adam)
  uriToPath   the path a file:// URI names, as adam writes it on linux
              (file:///home/u/x.adam -> /home/u/x.adam)
*/
var AdamLinux = (function () {
  'use strict';

  var IS_LINUX = !!(window.host && window.host.platform === 'linux');
  var TRIPLE = 'x86_64-linux-gnu';
  // A byte written as it is in a URI's path (Adam.LSP.URI's DoIsPlain)
  var ADAM_LINUX_URI_PLAIN = /[A-Za-z0-9\-._~\/:]/;

  function key(APath) {
    return APath ? APath : '';
  }

  function revealKey(APath) {
    var LKey = key(APath);

    if (LKey.length > 1) {
      LKey = LKey.replace(/\/+$/, '');
    }
    return LKey === '' && APath ? '/' : LKey;
  }

  function isUnder(AKey, ARoot) {
    if (AKey === ARoot) {
      return true;
    }
    // The file system root already ends in its separator
    if (ARoot === '/') {
      return AKey.indexOf('/') === 0;
    }
    return AKey.indexOf(ARoot + '/') === 0;
  }

  function isInside(AKey, ARoot) {
    return AKey !== ARoot && isUnder(AKey, ARoot);
  }

  function namesBelow(AKey, ARoot) {
    var LRest = ARoot === '/' ? AKey.substring(1) : AKey.substring(ARoot.length + 1);

    return LRest.split('/');
  }

  function samePath(AA, AB) {
    return !!AA && !!AB && AA === AB;
  }

  function pathToUri(APath) {
    var LBytes = new TextEncoder().encode(APath);
    var LOut = 'file://';
    var LIndex;
    var LChar;

    for (LIndex = 0; LIndex < LBytes.length; LIndex++) {
      LChar = String.fromCharCode(LBytes[LIndex]);
      if (LBytes[LIndex] < 128 && ADAM_LINUX_URI_PLAIN.test(LChar)) {
        LOut += LChar;
      } else {
        LOut += '%' + ('0' + LBytes[LIndex].toString(16).toUpperCase()).slice(-2);
      }
    }
    return LOut;
  }

  function uriToPath(AUri) {
    var LPath = AUri;

    // file:// + the path, whose own '/' starts it
    if (LPath.indexOf('file://') === 0) {
      LPath = LPath.substring(7);
    }
    try {
      LPath = decodeURIComponent(LPath);
    } catch (AError) {
      // Malformed escape: keep the raw text rather than lose the location
    }
    return LPath;
  }

  return {
    on: IS_LINUX,
    TRIPLE: TRIPLE,
    key: key,
    revealKey: revealKey,
    isUnder: isUnder,
    isInside: isInside,
    namesBelow: namesBelow,
    samePath: samePath,
    pathToUri: pathToUri,
    uriToPath: uriToPath
  };
})();

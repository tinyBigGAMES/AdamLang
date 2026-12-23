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

  Adam Editor - files a Markdown preview and the image viewer read.

  resolveLocal: the file a relative link or image in a document names. What
  would leave this machine is refused by its form, before any file call: a
  scheme (https:, file:, C:) and a leading slash or backslash (a network
  share opened by a README would hand it the user's sign-in).
  readImage: an image file as a data: URI, its type told by its first bytes,
  never by its name.
*/
'use strict';

const fs = require('fs');
const path = require('path');

// A larger file is refused with a message: the viewer holds it whole
const ADAM_IMAGE_MAX_BYTES = 128 * 1024 * 1024;

// { ok: true, path } or { ok: false, error }. AFrom = the document's own
// absolute path, ARef = the link as the document writes it (percent-encoded,
// a #fragment or ?query left out)
function resolveLocal(AFrom, ARef) {
  let LRef;

  if (typeof AFrom !== 'string' || !path.isAbsolute(AFrom) || typeof ARef !== 'string') {
    return { ok: false, error: 'the document has no folder yet: save it first' };
  }
  try {
    LRef = decodeURIComponent(ARef.replace(/[?#].*$/, ''));
  } catch (AErr) {
    return { ok: false, error: 'not a valid link: ' + ARef };
  }
  if (LRef === '' || LRef.includes('\0') || LRef.includes(':') || /^[\\/]/.test(LRef)) {
    return { ok: false, error: 'not a file beside the document: ' + ARef };
  }
  return { ok: true, path: path.resolve(path.dirname(AFrom), LRef) };
}

// The image type of a file's first bytes, '' = none the viewer shows
function imageType(ABytes) {
  const LText = ABytes.toString('latin1', 0, 12);

  if (LText.startsWith('\x89PNG\r\n\x1a\n')) {
    return 'image/png';
  }
  if (LText.startsWith('\xff\xd8\xff')) {
    return 'image/jpeg';
  }
  if (LText.startsWith('GIF87a') || LText.startsWith('GIF89a')) {
    return 'image/gif';
  }
  if (LText.startsWith('BM')) {
    return 'image/bmp';
  }
  if (LText.startsWith('RIFF') && LText.slice(8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return '';
}

// { ok: true, path, url, bytes } or { ok: false, error }. ASvg = an .svg is
// taken too (a Markdown image; shown in an <img>, where no script runs)
function readImage(AFile, ASvg) {
  let LStat;
  let LBytes;
  let LType;

  try {
    LStat = fs.statSync(AFile);
    if (!LStat.isFile()) {
      return { ok: false, error: 'not a file' };
    }
    if (LStat.size > ADAM_IMAGE_MAX_BYTES) {
      return { ok: false, error: 'the file is larger than ' + (ADAM_IMAGE_MAX_BYTES / 1048576) + ' MB' };
    }
    LBytes = fs.readFileSync(AFile);
  } catch (AErr) {
    return { ok: false, error: String(AErr && AErr.message ? AErr.message : AErr) };
  }
  LType = imageType(LBytes);
  if (LType === '' && ASvg === true && /\.svg$/i.test(AFile)) {
    LType = 'image/svg+xml';
  }
  if (LType === '') {
    return { ok: false, error: 'not a PNG, JPEG, GIF, BMP or WebP image' };
  }
  return { ok: true, path: AFile, bytes: LBytes.length,
    url: 'data:' + LType + ';base64,' + LBytes.toString('base64') };
}

module.exports = { resolveLocal, imageType, readImage };

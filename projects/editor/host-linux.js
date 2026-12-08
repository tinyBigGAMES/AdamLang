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

  Adam Editor - the linux host's own parts (main process).

  Where linux differs from Windows, linux's code lives here, beside the
  Windows code it stands in for: the Windows lines stay as they were and
  run only on Windows; each caller picks with IS_LINUX. Linux paths are
  handled with path.posix, so these routines read the same wherever they
  are checked.

  IS_LINUX           true on a linux host
  COMPILER_NAME      the compiler's file name in bin (Windows: adam.exe)
  pathKey            a path's key: resolved, case kept (linux file names
                     are case-sensitive: Foo.adam and foo.adam are two files)
  nameKey            a base name's key: case kept
  isUnder            AKey is ARoot or a path inside it
  isHostProgram      a debug host: an absolute path to an existing ELF
                     program with the execute bit (Windows: an existing .exe)
  hostDialogOptions  the host picker: every file, no extension filter
  killTree           Stop: the process and everything it started (Windows:
                     taskkill /T)
  WINDOW_ICON        the window icon: linux cannot load .ico (Windows:
                     assets\icon.ico)
  whenMoveEnds       linux has no 'moved' / 'resized' events: calls back
                     once a move / resize has been quiet for a moment
*/
'use strict';

const fs = require('fs');
const path = require('path');

const IS_LINUX = process.platform === 'linux';
const COMPILER_NAME = 'adam';
const WINDOW_ICON = path.join(__dirname, 'assets', 'icon.png');
// The first four bytes of every ELF file
const ELF_MAGIC = Buffer.from([0x7f, 0x45, 0x4c, 0x46]);
// ms a move / resize must be quiet before it counts as ended
const MOVE_QUIET_MS = 300;

// A path's key: resolved, case kept
function pathKey(APath) {
  return path.posix.resolve(APath);
}

// A base name's key: case kept
function nameKey(AName) {
  return AName;
}

// True when AKey is ARoot itself or a path inside it (both keys)
function isUnder(AKey, ARoot) {
  if (AKey === ARoot) {
    return true;
  }
  // The file system root already ends in its separator
  if (ARoot === '/') {
    return AKey.startsWith('/');
  }
  return AKey.startsWith(ARoot + '/');
}

// A debug host: an absolute path to an existing ELF file this user may run
function isHostProgram(APath) {
  const LHead = Buffer.alloc(ELF_MAGIC.length);
  let LFd = -1;
  let LRead = 0;

  if (typeof APath !== 'string' || !path.posix.isAbsolute(APath)) {
    return false;
  }
  try {
    if (!fs.statSync(APath).isFile()) {
      return false;
    }
    fs.accessSync(APath, fs.constants.X_OK);
    LFd = fs.openSync(APath, 'r');
    LRead = fs.readSync(LFd, LHead, 0, LHead.length, 0);
    return LRead === LHead.length && LHead.equals(ELF_MAGIC);
  } catch (AError) {
    // Missing, unreadable or not executable: not a host
    return false;
  } finally {
    if (LFd >= 0) {
      fs.closeSync(LFd);
    }
  }
}

// The host picker's options: any file may be a program on linux
function hostDialogOptions(ASourceName, ADefaultPath) {
  return {
    title: 'Host program that loads the library of ' + ASourceName,
    defaultPath: ADefaultPath,
    properties: ['openFile']
  };
}

// The parent of APid from /proc/<pid>/stat, -1 when it cannot be read.
// The second field (the command name, in parentheses) may hold spaces and
// ')', so the fields are counted after its last ')': state, then ppid.
function parentOf(APid) {
  let LText;
  let LFields;

  try {
    LText = fs.readFileSync('/proc/' + APid + '/stat', 'utf8');
  } catch (AError) {
    // The process ended while the tree was being read
    return -1;
  }
  LFields = LText.substring(LText.lastIndexOf(')') + 2).split(' ');
  return parseInt(LFields[1], 10);
}

// Sends ASignal to APid; a process already gone is no error
function signalProcess(APid, ASignal) {
  try {
    process.kill(APid, ASignal);
  } catch (AError) {
    // ESRCH: it ended on its own
  }
}

// Stops APid and every process below it. Each one is frozen (SIGSTOP)
// before its children are looked up, so none starts a new child while the
// tree is read; then all are killed (SIGKILL reaches a frozen process).
function killTree(APid) {
  const LTree = [APid];
  let LIndex = 0;
  let LEntries;
  let LPid;

  signalProcess(APid, 'SIGSTOP');
  while (LIndex < LTree.length) {
    try {
      LEntries = fs.readdirSync('/proc');
    } catch (AError) {
      LEntries = [];
    }
    for (const LName of LEntries) {
      if (/^[0-9]+$/.test(LName)) {
        LPid = parseInt(LName, 10);
        if (parentOf(LPid) === LTree[LIndex] && LTree.indexOf(LPid) < 0) {
          signalProcess(LPid, 'SIGSTOP');
          LTree.push(LPid);
        }
      }
    }
    LIndex++;
  }
  for (LIndex = LTree.length - 1; LIndex >= 0; LIndex--) {
    signalProcess(LTree[LIndex], 'SIGKILL');
  }
}

// Calls ADone once AWindow's move / resize has been quiet for MOVE_QUIET_MS
// (Windows has 'moved' / 'resized' for this; linux only has the live events)
function whenMoveEnds(AWindow, ADone) {
  let LTimer = null;
  const LRestart = () => {
    if (LTimer) {
      clearTimeout(LTimer);
    }
    LTimer = setTimeout(() => {
      LTimer = null;
      ADone();
    }, MOVE_QUIET_MS);
  };

  AWindow.on('move', LRestart);
  AWindow.on('resize', LRestart);
}

module.exports = {
  IS_LINUX,
  COMPILER_NAME,
  WINDOW_ICON,
  pathKey,
  nameKey,
  isUnder,
  isHostProgram,
  hostDialogOptions,
  killTree,
  whenMoveEnds
};

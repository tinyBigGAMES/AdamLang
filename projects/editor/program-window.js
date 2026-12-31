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

  Adam Editor - a program's window (adam build -r on WebAssembly).

  No part of the editor: the Electron the box has, started by
  bin/res/wasm/adam_run.js to show one page, which that script serves. The
  page is what a browser tab gives it: a sandbox, no Node, no bridge. The
  editor itself is not loaded.
*/
'use strict';

const { app, BrowserWindow, Menu } = require('electron');

const PROGRAM_WINDOW_W = 1280;
const PROGRAM_WINDOW_H = 720;
// Where a window nobody is to see is put (a test's)
const PROGRAM_WINDOW_AWAY = -32000;
// What a test's page writes to its console to be clicked at a place of its own (CSS pixels): the
// browser takes only the system's input for a person's, which sound and a full screen wait for
const PROGRAM_CLICK = /^adam-test: click (\d+) (\d+)$/;
// A page that has only just opened may lose a click (on Linux its first one): this one listens for
// it in the page, the next says whether it came, and a click that did not is sent again
const PROGRAM_CLICK_LISTEN = `globalThis.adamTestClick = new Promise((tell) => {
  addEventListener('pointerup', () => tell(true), { capture: true, once: true });
  setTimeout(() => tell(false), 250);
}); true`;
const PROGRAM_CLICK_CAME = 'globalThis.adamTestClick';
const PROGRAM_CLICK_TRIES = 40;
// What a test's page writes there to have this process end as a browser that falls does
const PROGRAM_FALL = 'adam-test: fall';
const PROGRAM_FALL_CODE = 7;

// AClick sent to APage until the page has had it
async function clickUntilCome(APage, AClick) {
  for (let LTry = 0; LTry < PROGRAM_CLICK_TRIES; LTry += 1) {
    await APage.executeJavaScript(PROGRAM_CLICK_LISTEN);
    APage.sendInputEvent({ type: 'mouseDown', ...AClick });
    APage.sendInputEvent({ type: 'mouseUp', ...AClick });
    if (await APage.executeJavaScript(PROGRAM_CLICK_CAME)) {
      return;
    }
  }
}

// AText: { url, data (this program's own browser data), title, quiet } as JSON
function openProgramWindow(AText) {
  const LWanted = JSON.parse(AText);
  if (!/^http:\/\/127\.0\.0\.1:\d+\//.test(LWanted.url)) {
    app.exit(1);
    return;
  }
  const say = (AWhy) => {
    if (process.connected) {
      process.send(AWhy);
    }
  };
  // Must run before anything uses it
  app.setPath('userData', LWanted.data);
  Menu.setApplicationMenu(null);
  if (LWanted.quiet) {
    // Off the screen it is still drawn, or its page would never get a frame
    app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
    app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
    // A test needs WebGL, not a fast card: a machine with none draws it itself
    app.commandLine.appendSwitch('enable-unsafe-swiftshader');
  }
  // Whoever started it is gone (Ctrl+C, its terminal closed): so is the window
  process.on('disconnect', () => app.exit(0));
  app.on('window-all-closed', () => app.quit());

  app.whenReady().then(() => {
    const LWindow = new BrowserWindow({
      width: PROGRAM_WINDOW_W,
      height: PROGRAM_WINDOW_H,
      useContentSize: true,
      title: LWanted.title,
      show: false,
      skipTaskbar: LWanted.quiet,
      focusable: !LWanted.quiet,
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        // Chrome's own rule: Electron's lets a page sound before anyone touched it
        autoplayPolicy: 'document-user-activation-required',
        backgroundThrottling: !LWanted.quiet
      }
    });
    if (LWanted.quiet) {
      LWindow.setPosition(PROGRAM_WINDOW_AWAY, PROGRAM_WINDOW_AWAY);
      LWindow.showInactive();
    } else {
      LWindow.once('ready-to-show', () => LWindow.show());
    }
    const LPage = LWindow.webContents;
    LPage.on('render-process-gone', (AEvent, ADetails) => say(`The program's page ended: ${ADetails.reason}`));
    LPage.on('did-fail-load', (AEvent, ACode, AWhat, AUrl, AMain) => {
      // -3: given up for another address, not a failure
      if (AMain && ACode !== -3) {
        say(`The program's page did not load: ${AWhat}`);
      }
    });
    // F12: the browser's own tools, as in any browser
    LPage.on('before-input-event', (AEvent, AInput) => {
      if (AInput.type === 'keyDown' && AInput.key === 'F12') {
        LPage.toggleDevTools();
        AEvent.preventDefault();
      }
    });
    if (LWanted.quiet) {
      // Its sound is played and measured, not heard
      LPage.setAudioMuted(true);
      let LClicks = Promise.resolve();
      LPage.on('console-message', (AEvent) => {
        if (AEvent.message === PROGRAM_FALL) {
          app.exit(PROGRAM_FALL_CODE);
          return;
        }
        const LPlace = PROGRAM_CLICK.exec(AEvent.message);
        if (LPlace === null) {
          return;
        }
        const LClick = { x: Number(LPlace[1]), y: Number(LPlace[2]), button: 'left', clickCount: 1 };
        // One after another, each until it has come; a page that ended meanwhile wants none
        LClicks = LClicks.then(() => clickUntilCome(LPage, LClick)).catch(() => {});
      });
    }
    LWindow.loadURL(LWanted.url);
  });
}

module.exports = { openProgramWindow };

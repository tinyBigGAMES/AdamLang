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
  worker.js - the part of tea_timer.adam without a window: the browser wakes it
  when the alarm rings, and it marks the button in the toolbar
*******************************************************************************/
"use strict";

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "tea") {
    chrome.action.setBadgeBackgroundColor({ color: "#a8502a" });
    chrome.action.setBadgeText({ text: "tea!" });
  }
});

// The tea was poured, or another one is drawing
chrome.runtime.onMessage.addListener((message) => {
  if (message === "stopped") {
    chrome.action.setBadgeText({ text: "" });
  }
});

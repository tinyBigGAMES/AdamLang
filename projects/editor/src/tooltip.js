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

  Adam Editor - the editor's own hover box (renderer).

  The system tooltip (an element's title) draws plain grey text the editor
  cannot style; this one is a panel the editor draws, its look in
  editor.css (.adam-tip), so a line that matters can stand out (his word
  s190: the explorer's "set as active project" hint). attach(AElement,
  AGetLines) shows AGetLines() after the pointer rests on AElement for
  ADAM_TIP_DELAY ms; lines are [{ text, emphasis }] (emphasis: the stand-out
  line). Hidden on leave, a press, a wheel or a key. Placed below the
  element, kept inside the window.
*/
'use strict';

var AdamTooltip = (function () {
  // How long the pointer rests before the box shows (the system tooltip's feel)
  var ADAM_TIP_DELAY = 500;
  // Gap between the element and the box, and the box and the window's edge
  var ADAM_TIP_GAP = 6;

  var gBox = null;
  var gTimer = 0;

  // The one box, made on first use
  function box() {
    if (!gBox) {
      gBox = document.createElement('div');
      gBox.className = 'adam-tip hidden';
      gBox.setAttribute('role', 'tooltip');
      document.body.appendChild(gBox);
    }
    return gBox;
  }

  function hide() {
    if (gTimer) {
      clearTimeout(gTimer);
      gTimer = 0;
    }
    if (gBox) {
      gBox.classList.add('hidden');
    }
  }

  // AElement's lines in the box, placed below it (above when there is no
  // room below), never past the window's edges
  function show(AElement, ALines) {
    var LBox = box();
    var LRect;
    var LLeft;
    var LTop;
    var LIndex;
    var LLine;
    var LRow;

    LBox.replaceChildren();
    for (LIndex = 0; LIndex < ALines.length; LIndex++) {
      LLine = ALines[LIndex];
      LRow = document.createElement('div');
      LRow.className = LLine.emphasis ? 'adam-tip-line emphasis' : 'adam-tip-line';
      LRow.textContent = LLine.text;
      LBox.appendChild(LRow);
    }
    LBox.classList.remove('hidden');
    LRect = AElement.getBoundingClientRect();
    LLeft = LRect.left + ADAM_TIP_GAP;
    LTop = LRect.bottom + ADAM_TIP_GAP;
    if (LLeft + LBox.offsetWidth > window.innerWidth - ADAM_TIP_GAP) {
      LLeft = window.innerWidth - ADAM_TIP_GAP - LBox.offsetWidth;
    }
    if (LTop + LBox.offsetHeight > window.innerHeight - ADAM_TIP_GAP) {
      LTop = LRect.top - ADAM_TIP_GAP - LBox.offsetHeight;
    }
    LBox.style.left = Math.max(ADAM_TIP_GAP, LLeft) + 'px';
    LBox.style.top = Math.max(ADAM_TIP_GAP, LTop) + 'px';
  }

  // AElement shows AGetLines() (asked each time, so it is always current)
  // on hover; no lines = no box
  function attach(AElement, AGetLines) {
    AElement.addEventListener('mouseenter', function () {
      hide();
      gTimer = setTimeout(function () {
        var LLines = AGetLines();

        gTimer = 0;
        if (Array.isArray(LLines) && LLines.length > 0) {
          show(AElement, LLines);
        }
      }, ADAM_TIP_DELAY);
    });
    AElement.addEventListener('mouseleave', hide);
    AElement.addEventListener('mousedown', hide);
  }

  // Anything that moves or changes what is under the pointer closes it
  window.addEventListener('wheel', hide, { passive: true });
  window.addEventListener('keydown', hide);
  window.addEventListener('blur', hide);

  return {
    attach: attach,
    hide: hide
  };
})();

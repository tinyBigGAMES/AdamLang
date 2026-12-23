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

  Adam Editor - the image viewer: an image tab's picture (#image-view), fit to
  the tab or at any zoom, moved by dragging.

  An image tab holds no text and no Monaco model (renderer.js): its record is
  { url, bytes, width, height, fit, zoom, left, top }, made by newImage and
  kept while the tab is open, so each tab comes back as it was left. Zoom 1 is
  one image pixel on one screen pixel at any display scale.
*/
'use strict';

var AdamImageView = (function () {
  var ADAM_ZOOM_MIN = 0.02;
  var ADAM_ZOOM_MAX = 64;
  // One wheel notch or button press
  var ADAM_ZOOM_STEP = 1.25;
  // From here a pixel is drawn as a sharp square
  var ADAM_ZOOM_PIXELS = 2;

  // The record shown (null = hidden) and who is told of a new size
  var gImage = null;
  var gOnInfo = null;

  function byId(AId) {
    return document.getElementById(AId);
  }

  // True for a file the viewer opens. An .svg is text: it has the preview
  function isImagePath(APath) {
    return /\.(png|jpe?g|gif|bmp|webp)$/i.test(APath || '');
  }

  function newImage(ARes) {
    return { url: ARes.url, bytes: ARes.bytes, width: 0, height: 0, fit: true, zoom: 1, left: 0, top: 0 };
  }

  // The zoom that shows all of a AWidth x AHeight image in the box (screen
  // pixels); a smaller image is not enlarged
  function fitZoom(AWidth, AHeight, ABoxWidth, ABoxHeight) {
    if (AWidth <= 0 || AHeight <= 0 || ABoxWidth <= 0 || ABoxHeight <= 0) {
      return 1;
    }
    return Math.max(ADAM_ZOOM_MIN, Math.min(1, ABoxWidth / AWidth, ABoxHeight / AHeight));
  }

  function clampZoom(AZoom) {
    return Math.min(ADAM_ZOOM_MAX, Math.max(ADAM_ZOOM_MIN, AZoom));
  }

  // 812 B, 12.3 KB, 4.0 MB
  function sizeText(ABytes) {
    if (ABytes < 1024) {
      return ABytes + ' B';
    }
    if (ABytes < 1024 * 1024) {
      return (ABytes / 1024).toFixed(1) + ' KB';
    }
    return (ABytes / 1024 / 1024).toFixed(1) + ' MB';
  }

  // The status bar's text for the image
  function infoText(AImage) {
    return AImage.width + ' x ' + AImage.height + ' px, ' + sizeText(AImage.bytes);
  }

  function layout() {
    var LBox = byId('image-box');
    var LPicture = byId('image-picture');
    var LScale = window.devicePixelRatio || 1;

    if (!gImage || gImage.width === 0) {
      return;
    }
    if (gImage.fit) {
      gImage.zoom = fitZoom(gImage.width, gImage.height, LBox.clientWidth * LScale, LBox.clientHeight * LScale);
    }
    LPicture.style.width = (gImage.width * gImage.zoom / LScale) + 'px';
    LPicture.style.height = (gImage.height * gImage.zoom / LScale) + 'px';
    LPicture.classList.toggle('pixels', gImage.zoom >= ADAM_ZOOM_PIXELS);
    byId('image-zoom').textContent = Math.round(gImage.zoom * 100) + '%';
    byId('image-fit').classList.toggle('on', gImage.fit);
  }

  // AX / AY = the point (in the window) that stays where it is
  function zoomTo(AZoom, AX, AY) {
    var LPicture = byId('image-picture');
    var LBox = byId('image-box');
    var LOld;
    var LNew;
    var LPartX;
    var LPartY;

    if (!gImage || gImage.width === 0) {
      return;
    }
    LOld = LPicture.getBoundingClientRect();
    LPartX = (AX - LOld.left) / LOld.width;
    LPartY = (AY - LOld.top) / LOld.height;
    gImage.fit = false;
    gImage.zoom = clampZoom(AZoom);
    layout();
    LNew = LPicture.getBoundingClientRect();
    LBox.scrollLeft += LNew.left + LPartX * LNew.width - AX;
    LBox.scrollTop += LNew.top + LPartY * LNew.height - AY;
  }

  // A button's zoom keeps the middle of the box
  function zoomMiddle(AZoom) {
    var LRect = byId('image-box').getBoundingClientRect();

    zoomTo(AZoom, LRect.left + LRect.width / 2, LRect.top + LRect.height / 2);
  }

  function setFit() {
    if (gImage) {
      gImage.fit = true;
      layout();
    }
  }

  function onLoaded() {
    var LPicture = byId('image-picture');

    if (!gImage) {
      return;
    }
    gImage.width = LPicture.naturalWidth;
    gImage.height = LPicture.naturalHeight;
    byId('image-error').classList.add('hidden');
    LPicture.classList.remove('hidden');
    layout();
    byId('image-box').scrollLeft = gImage.left;
    byId('image-box').scrollTop = gImage.top;
    gOnInfo(infoText(gImage));
  }

  // Its first bytes are an image's, the rest is damaged
  function onFailed() {
    if (gImage) {
      byId('image-picture').classList.add('hidden');
      byId('image-error').classList.remove('hidden');
      gOnInfo(sizeText(gImage.bytes));
    }
  }

  function show(AImage) {
    if (gImage !== AImage) {
      leave();
      gImage = AImage;
      gOnInfo('');
      byId('image-view').classList.remove('hidden');
      byId('image-picture').src = AImage.url;
    }
    byId('image-box').focus();
  }

  // Remembers where the shown image was scrolled to
  function leave() {
    if (gImage) {
      gImage.left = byId('image-box').scrollLeft;
      gImage.top = byId('image-box').scrollTop;
      gImage = null;
    }
  }

  function hide() {
    leave();
    byId('image-view').classList.add('hidden');
    byId('image-picture').removeAttribute('src');
  }

  // The file changed on disk: the new picture, zoom and place kept
  function update(AImage, ARes) {
    AImage.url = ARes.url;
    AImage.bytes = ARes.bytes;
    if (gImage === AImage) {
      AImage.left = byId('image-box').scrollLeft;
      AImage.top = byId('image-box').scrollTop;
      byId('image-picture').src = AImage.url;
    }
  }

  // Dragging moves a picture larger than the box
  function initDrag(ABox) {
    ABox.addEventListener('pointerdown', function (AEvent) {
      var LX = AEvent.clientX;
      var LY = AEvent.clientY;
      var LLeft = ABox.scrollLeft;
      var LTop = ABox.scrollTop;

      // A press on a scrollbar is the scrollbar's
      if (AEvent.button !== 0 || AEvent.target === ABox && (AEvent.offsetX > ABox.clientWidth ||
          AEvent.offsetY > ABox.clientHeight)) {
        return;
      }

      function onMove(AMove) {
        ABox.scrollLeft = LLeft - (AMove.clientX - LX);
        ABox.scrollTop = LTop - (AMove.clientY - LY);
      }

      function onUp() {
        ABox.classList.remove('dragging');
        ABox.removeEventListener('pointermove', onMove);
        ABox.removeEventListener('pointerup', onUp);
        ABox.removeEventListener('pointercancel', onUp);
      }

      ABox.setPointerCapture(AEvent.pointerId);
      ABox.classList.add('dragging');
      ABox.addEventListener('pointermove', onMove);
      ABox.addEventListener('pointerup', onUp);
      ABox.addEventListener('pointercancel', onUp);
    });
  }

  // AOnInfo(text): the shown image's pixel and file size, for the status bar
  function init(AOnInfo) {
    var LBox = byId('image-box');
    var LPicture = byId('image-picture');

    gOnInfo = AOnInfo;
    LPicture.addEventListener('load', onLoaded);
    LPicture.addEventListener('error', onFailed);
    LBox.addEventListener('wheel', function (AEvent) {
      AEvent.preventDefault();
      if (gImage && AEvent.deltaY !== 0) {
        zoomTo(gImage.zoom * (AEvent.deltaY < 0 ? ADAM_ZOOM_STEP : 1 / ADAM_ZOOM_STEP), AEvent.clientX, AEvent.clientY);
      }
    }, { passive: false });
    byId('image-in').addEventListener('click', function () {
      zoomMiddle(gImage ? gImage.zoom * ADAM_ZOOM_STEP : 1);
    });
    byId('image-out').addEventListener('click', function () {
      zoomMiddle(gImage ? gImage.zoom / ADAM_ZOOM_STEP : 1);
    });
    byId('image-one').addEventListener('click', function () {
      zoomMiddle(1);
    });
    byId('image-fit').addEventListener('click', setFit);
    initDrag(LBox);
    // The box changed size (window, sash, panel): a fitted picture follows
    new ResizeObserver(layout).observe(LBox);
  }

  return {
    init: init,
    isImagePath: isImagePath,
    newImage: newImage,
    fitZoom: fitZoom,
    clampZoom: clampZoom,
    infoText: infoText,
    show: show,
    hide: hide,
    update: update
  };
})();

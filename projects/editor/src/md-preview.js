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

  Adam Editor - the preview beside a document's text: Markdown (and an .svg's
  picture), drawn again as the text changes.

  Markdown goes through markdown-it (vendor/markdown-it, CommonMark). The HTML
  a document may hold (a README's centered logo) is never put in the page as
  written: it is parsed in a document of its own, where nothing loads or runs,
  and rebuilt from the tags and attributes listed here (ADAM_TAGS, cleanNode);
  any other tag, a <script> say, is shown as its text. Nothing is fetched: an image beside the document is read by main.js (local-files.js),
  a remote one is named instead. A web link opens in the default browser, a
  link to a file beside the document opens that file in a tab, a #heading
  scrolls to it. The look is src/md-preview.css.

  renderer.js decides when it shows (syncPreview); this unit owns #preview.
*/
'use strict';

var AdamPreview = (function () {
  // ms the text must be quiet before it is drawn again
  var ADAM_PREVIEW_DELAY = 150;

  // The tags kept from a document; every other one becomes text
  var ADAM_TAGS = ('a b blockquote br center code dd del details div dl dt em h1 h2 h3 h4 h5 h6 hr i img ' +
    'ins kbd li ol p pre s span strong sub summary sup table tbody td tfoot th thead tr u ul').split(' ');
  // The attributes kept as they are (href, src, id, class, style: cleanNode)
  var ADAM_ATTRIBUTES = ['align', 'alt', 'colspan', 'height', 'open', 'rowspan', 'start', 'title', 'width'];

  var gMonaco = null;
  // { openPath(path), openUrl(url) }
  var gDeps = null;
  var gMarkdown = null;
  // The document shown: its path ('' = hidden), its text as last drawn, and
  // the timer of a draw to come
  var gPath = '';
  var gText = null;
  var gTimer = null;
  // The shown document's images: link as written -> { url } or { error }
  var gImages = {};
  // Coloured code blocks: language + text -> HTML from Monaco
  var gColored = {};

  function pane() {
    return document.getElementById('preview');
  }

  // 'markdown', 'svg' or '' (no preview) for a file
  function kindOf(APath) {
    if (/\.(md|markdown)$/i.test(APath || '')) {
      return 'markdown';
    }
    if (/\.svg$/i.test(APath || '')) {
      return 'svg';
    }
    return '';
  }

  // A heading's id as GitHub makes it: lower case, blanks to '-', letters /
  // digits / '-' / '_' kept; the same heading again gets -1, -2, ...
  function slugOf(AText, ASeen) {
    var LBase = AText.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_\-]/gu, '').replace(/\s/g, '-');
    var LSlug = LBase;
    var LCount = 0;

    while (Object.prototype.hasOwnProperty.call(ASeen, LSlug)) {
      LCount++;
      LSlug = LBase + '-' + LCount;
    }
    ASeen[LSlug] = true;
    return LSlug;
  }

  // The headings' ids, set on their tokens. The prefix keeps a heading named
  // like one of the window's own elements apart from it
  function addHeadingIds(AState) {
    var LSeen = {};
    var LIndex;
    var LText;

    for (LIndex = 0; LIndex < AState.tokens.length; LIndex++) {
      if (AState.tokens[LIndex].type === 'heading_open') {
        LText = AState.tokens[LIndex + 1].children.reduce(function (ASum, AItem) {
          return ASum + (AItem.type === 'text' || AItem.type === 'code_inline' ? AItem.content : '');
        }, '');
        AState.tokens[LIndex].attrSet('id', 'md-' + slugOf(LText, LSeen));
      }
    }
  }

  function markdown() {
    if (!gMarkdown) {
      gMarkdown = window.markdownit({ html: true, linkify: true });
      // Only a written-out address is a link: README.md is no web site
      gMarkdown.linkify.set({ fuzzyLink: false, fuzzyEmail: false });
      gMarkdown.core.ruler.push('adam_heading_ids', addHeadingIds);
    }
    return gMarkdown;
  }

  // The attributes of ANode a preview needs, onto ACopy
  function cleanAttributes(ANode, ACopy) {
    var LHref = (ANode.getAttribute('href') || '').replace(/[\x00-\x20]/g, '');
    var LId = ANode.getAttribute('id') || ANode.getAttribute('name') || '';
    var LClass = ANode.getAttribute('class') || '';
    var LStyle = ANode.getAttribute('style') || '';

    ADAM_ATTRIBUTES.forEach(function (AName) {
      if (ANode.hasAttribute(AName)) {
        ACopy.setAttribute(AName, ANode.getAttribute(AName));
      }
    });
    if (ANode.localName === 'a' && LHref !== '' && markdown().validateLink(LHref)) {
      ACopy.setAttribute('href', LHref);
    }
    // No src: loadImages gives a local image its data, so the page never
    // asks for an address a document names
    if (ANode.localName === 'img') {
      ACopy.dataset.src = ANode.getAttribute('src') || '';
    }
    if (LId !== '') {
      ACopy.id = LId.indexOf('md-') === 0 ? LId : 'md-' + LId.toLowerCase();
    }
    // A fence's language and a table column's side, as markdown-it writes them
    if (/^language-\S+$/.test(LClass)) {
      ACopy.className = LClass;
    }
    if (/^text-align:(?:left|center|right)$/.test(LStyle)) {
      ACopy.style.textAlign = LStyle.slice('text-align:'.length);
    }
  }

  // The children of AFrom, cleaned, into ATo (the page's own new nodes)
  function cleanChildren(AFrom, ATo) {
    AFrom.childNodes.forEach(function (ANode) {
      var LCopy;

      if (ANode.nodeType === Node.TEXT_NODE) {
        ATo.appendChild(document.createTextNode(ANode.data));
      } else if (ANode.nodeType === Node.ELEMENT_NODE) {
        if (ADAM_TAGS.indexOf(ANode.localName) >= 0) {
          LCopy = document.createElement(ANode.localName);
          cleanAttributes(ANode, LCopy);
          cleanChildren(ANode, LCopy);
          ATo.appendChild(LCopy);
        } else {
          ATo.appendChild(document.createTextNode(ANode.outerHTML));
        }
      }
    });
  }

  // A Markdown text's page: an <article> of clean nodes
  function toArticle(AText) {
    var LPage = new DOMParser().parseFromString('<body>' + markdown().render(AText), 'text/html');
    var LArticle = document.createElement('article');

    LArticle.className = 'md-body';
    // A <script> or <style> opening the text lands in the head: shown too
    cleanChildren(LPage.head, LArticle);
    cleanChildren(LPage.body, LArticle);
    return LArticle;
  }

  function isRemote(ARef) {
    return /^(?:[a-z][a-z0-9+.\-]*:|[\\/]{2})/i.test(ARef);
  }

  // An image that cannot be shown: its text and why, in its place
  function imageNote(AImage, AWhy) {
    var LNote = document.createElement('span');

    LNote.className = 'md-noimage';
    LNote.textContent = AImage.alt || 'image';
    LNote.title = AWhy + ': ' + AImage.dataset.src;
    AImage.replaceWith(LNote);
  }

  function showImage(AImage, AResult) {
    if (AResult.url) {
      AImage.src = AResult.url;
    } else {
      imageNote(AImage, AResult.error);
    }
  }

  // Gives each image its data; a file is read once while its document shows
  async function loadImages(AContent, APath) {
    var LImages = Array.from(AContent.querySelectorAll('img[data-src]'));
    var LIndex;
    var LRef;
    var LRes;

    // The ones already read first, in one go: no flicker while typing
    LImages = LImages.filter(function (AImage) {
      if (isRemote(AImage.dataset.src)) {
        imageNote(AImage, 'Not loaded: the preview fetches nothing from the web');
        return false;
      }
      if (gImages[AImage.dataset.src]) {
        showImage(AImage, gImages[AImage.dataset.src]);
        return false;
      }
      return true;
    });
    for (LIndex = 0; LIndex < LImages.length; LIndex++) {
      LRef = LImages[LIndex].dataset.src;
      LRes = await window.host.readLinkedImage(APath, LRef);
      if (gPath !== APath) {
        return;
      }
      gImages[LRef] = LRes.ok ? { url: LRes.url } : { error: LRes.error };
      showImage(LImages[LIndex], gImages[LRef]);
    }
  }

  // Colours the fenced blocks whose language the editor knows
  async function colorCode(AContent) {
    var LBlocks = Array.from(AContent.querySelectorAll('pre > code[class^="language-"]'));
    var LIndex;
    var LName;
    var LLanguage;
    var LText;
    var LKey;

    for (LIndex = 0; LIndex < LBlocks.length; LIndex++) {
      LName = LBlocks[LIndex].className.slice('language-'.length).toLowerCase();
      LLanguage = languageNamed(LName);
      if (LLanguage) {
        LText = LBlocks[LIndex].textContent.replace(/\n$/, '');
        LKey = LLanguage + '\n' + LText;
        if (!gColored[LKey]) {
          gColored[LKey] = await gMonaco.editor.colorize(LText, LLanguage, { tabSize: 2 });
        }
        LBlocks[LIndex].innerHTML = gColored[LKey];
      }
    }
  }

  // Monaco's language id for a fence's word (its id, an alias or its
  // extension), '' = none
  function languageNamed(AName) {
    var LFound = gMonaco.languages.getLanguages().find(function (AItem) {
      return AItem.id === AName || (AItem.extensions || []).indexOf('.' + AName) >= 0 ||
        (AItem.aliases || []).some(function (AAlias) { return AAlias.toLowerCase() === AName; });
    });

    return LFound ? LFound.id : '';
  }

  function drawMarkdown(AText, APath) {
    var LContent = toArticle(AText);

    pane().replaceChildren(LContent);
    loadImages(LContent, APath);
    colorCode(LContent);
  }

  // The picture of an .svg's text, in an <img>: nothing in it runs
  function drawSvg(AText) {
    var LBox = document.createElement('div');
    var LImage = document.createElement('img');

    LBox.className = 'md-svg';
    LImage.alt = 'not a valid SVG yet';
    LImage.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(AText);
    LBox.appendChild(LImage);
    pane().replaceChildren(LBox);
  }

  function draw(APath, AText) {
    var LTop = pane().scrollTop;

    gText = AText;
    if (kindOf(APath) === 'svg') {
      drawSvg(AText);
    } else {
      drawMarkdown(AText, APath);
    }
    pane().scrollTop = LTop;
  }

  // Shows APath's preview; AGetText() = its text now. Another document is
  // drawn at once, the same one once its text has been quiet for a moment
  function show(APath, AGetText) {
    clearTimeout(gTimer);
    if (gPath !== APath) {
      gPath = APath;
      gImages = {};
      gColored = {};
      pane().scrollTop = 0;
      draw(APath, AGetText());
      pane().scrollTop = 0;
      return;
    }
    gTimer = setTimeout(function () {
      var LText = AGetText();
      if (gPath === APath && LText !== gText) {
        draw(APath, LText);
      }
    }, ADAM_PREVIEW_DELAY);
  }

  function hide() {
    clearTimeout(gTimer);
    if (gPath !== '') {
      gPath = '';
      gText = null;
      gImages = {};
      gColored = {};
      pane().replaceChildren();
    }
  }

  // A click on a link: the page itself never goes anywhere
  async function onClick(AEvent) {
    var LLink = AEvent.target.closest ? AEvent.target.closest('a[href]') : null;
    var LRef;
    var LTarget;
    var LRes;

    if (!LLink) {
      return;
    }
    AEvent.preventDefault();
    LRef = LLink.getAttribute('href');
    if (LRef.charAt(0) === '#') {
      try {
        LTarget = document.getElementById('md-' + decodeURIComponent(LRef.slice(1)).toLowerCase());
      } catch (AErr) {
        LTarget = null;
      }
      if (LTarget) {
        LTarget.scrollIntoView();
      }
    } else if (isRemote(LRef)) {
      // main.js hands http(s) alone to the browser
      gDeps.openUrl(LRef);
    } else {
      LRes = await window.host.resolveLink(gPath, LRef);
      if (LRes.ok) {
        gDeps.openPath(LRes.path);
      }
    }
  }

  function init(AMonaco, ADeps) {
    gMonaco = AMonaco;
    gDeps = ADeps;
    pane().addEventListener('click', onClick);
  }

  return {
    init: init,
    kindOf: kindOf,
    show: show,
    hide: hide
  };
})();

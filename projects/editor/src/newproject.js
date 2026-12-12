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

  Adam Editor - New Project dialog (renderer).

  File > New Project. One form: the name, the type (exe / dll / lib) and
  the folder to make it in (Browse asks main.js for it; it starts at the
  last folder a dialog used). Create hands the three to main.js
  (window.host.newProject), which runs adam init there; the dialog stays
  open and busy until adam answers. A failure is shown IN the dialog with
  adam's own lines, so nothing fails silently; success closes it and the
  caller's onCreated opens the project. Esc, Cancel or a click on the
  backdrop closes it (not while adam runs); Enter is Create.
*/
'use strict';

var AdamNewProject = (function () {
  var ADAM_NP_KINDS = [
    { kind: 'exe', text: 'exe - a program' },
    { kind: 'dll', text: 'dll - a shared library' },
    { kind: 'lib', text: 'lib - a static library' },
    { kind: 'package', text: 'package - a package to publish' }
  ];
  // The type whose four fields show (adam init <name> package needs them all)
  var ADAM_NP_PACKAGE = 'package';

  var gRoot = null;
  var gName = null;
  var gKind = null;
  var gParent = null;
  var gBrowse = null;
  // The output folder: a full path that follows Create in and Name until it
  // is typed into (gOutputEdited); adam keeps it relative to the project
  var gOutput = null;
  var gOutputEdited = false;
  var gCreate = null;
  var gCancel = null;
  var gError = null;
  // A package's fields: their box (shown for the package type) and controls
  var gPackageBox = null;
  var gLicense = null;
  var gId = null;
  var gAuthor = null;
  var gDescription = null;
  var gBusy = false;
  var gOnCreated = null;
  var gOnClose = null;

  function isOpen() {
    return !!gRoot && !gRoot.classList.contains('hidden');
  }

  // One labelled row: the caption above its control
  function field(ABox, ACaption, AControl) {
    var LLabel = document.createElement('label');
    var LCaption = document.createElement('span');

    LLabel.className = 'np-field';
    LCaption.className = 'np-caption';
    LCaption.textContent = ACaption;
    LLabel.appendChild(LCaption);
    LLabel.appendChild(AControl);
    ABox.appendChild(LLabel);
  }

  function makeButton(AClass, AText, AOnClick) {
    var LButton = document.createElement('button');
    LButton.className = AClass;
    LButton.textContent = AText;
    LButton.type = 'button';
    LButton.addEventListener('click', AOnClick);
    return LButton;
  }

  function makeKindSelect() {
    var LSelect = document.createElement('select');
    var LIndex;
    var LOption;

    LSelect.className = 'np-input';
    for (LIndex = 0; LIndex < ADAM_NP_KINDS.length; LIndex++) {
      LOption = document.createElement('option');
      LOption.value = ADAM_NP_KINDS[LIndex].kind;
      LOption.textContent = ADAM_NP_KINDS[LIndex].text;
      LSelect.appendChild(LOption);
    }
    return LSelect;
  }

  function makeText(APlaceholder) {
    var LInput = document.createElement('input');

    LInput.className = 'np-input';
    LInput.type = 'text';
    LInput.spellcheck = false;
    LInput.placeholder = APlaceholder;
    LInput.addEventListener('input', refreshCreate);
    return LInput;
  }

  function isPackage() {
    return gKind.value === ADAM_NP_PACKAGE;
  }

  // The four package fields as typed (the license as picked)
  function packageValues() {
    return {
      license: gLicense.value,
      id: gId.value.trim(),
      author: gAuthor.value.trim(),
      description: gDescription.value.trim()
    };
  }

  // The first package field still empty ('' when all four are filled)
  function missingPackageField() {
    var LValues = packageValues();

    if (LValues.license === '') {
      return 'Pick the package\'s license.';
    }
    if (LValues.id === '') {
      return 'Type the package\'s id, the address it is published at.';
    }
    if (LValues.author === '') {
      return 'Type the package\'s author.';
    }
    if (LValues.description === '') {
      return 'Type the package\'s one-line description.';
    }
    return '';
  }

  // <Create in>\<Name>\output, in the separator the folder is written with
  function defaultOutput() {
    var LParent = gParent.value.trim();
    var LName = gName.value.trim();
    var LSep = LParent.indexOf('\\') >= 0 ? '\\' : '/';

    if (LParent === '' || LName === '') {
      return '';
    }
    if (LParent.charAt(LParent.length - 1) === LSep) {
      LParent = LParent.substring(0, LParent.length - 1);
    }
    return LParent + LSep + LName + LSep + 'output';
  }

  // The output field follows Create in and Name until it is typed into
  function refreshOutput() {
    if (!gOutputEdited) {
      gOutput.value = defaultOutput();
    }
  }

  // Create is off for a package until its four fields are filled
  function refreshCreate() {
    if (!gCreate || gBusy) {
      return;
    }
    gCreate.disabled = isPackage() && missingPackageField() !== '';
  }

  // The package box follows the type
  function refreshKind() {
    gPackageBox.classList.toggle('hidden', !isPackage());
    gName.placeholder = isPackage() ? 'MyPackage' : 'MyProgram';
    refreshCreate();
  }

  // The licenses adam ships, its order kept (Adam's own first); none: the
  // list says why and Create stays off
  async function loadLicenses() {
    var LRes;
    var LOption;
    var LIndex;

    gLicense.textContent = '';
    try {
      LRes = await window.host.projectLicenses();
    } catch (AError) {
      LRes = { ok: false, licenses: [], error: AError.message };
    }
    if (!LRes || !LRes.ok || LRes.licenses.length === 0) {
      LOption = document.createElement('option');
      LOption.value = '';
      LOption.textContent = (LRes && LRes.error) || 'adam lists no license';
      gLicense.appendChild(LOption);
    } else {
      for (LIndex = 0; LIndex < LRes.licenses.length; LIndex++) {
        LOption = document.createElement('option');
        LOption.value = LRes.licenses[LIndex];
        LOption.textContent = LRes.licenses[LIndex];
        gLicense.appendChild(LOption);
      }
    }
    refreshCreate();
  }

  // Builds the form inside #newproject (index.html) on first use
  function ensureDom() {
    var LBox;
    var LTitle;
    var LFolderRow;
    var LButtons;

    if (gRoot) {
      return;
    }
    gRoot = document.getElementById('newproject');
    LBox = document.createElement('div');
    LBox.className = 'np-box';

    LTitle = document.createElement('div');
    LTitle.className = 'np-title';
    LTitle.textContent = 'New Project';
    LBox.appendChild(LTitle);

    gName = document.createElement('input');
    gName.className = 'np-input';
    gName.type = 'text';
    gName.spellcheck = false;
    gName.placeholder = 'MyProgram';
    gName.addEventListener('input', refreshOutput);
    field(LBox, 'Name', gName);

    gKind = makeKindSelect();
    gKind.addEventListener('change', refreshKind);
    field(LBox, 'Type', gKind);

    // A package's license, id, author and description: adam init needs all four
    gPackageBox = document.createElement('div');
    gPackageBox.className = 'np-package hidden';
    gLicense = document.createElement('select');
    gLicense.className = 'np-input';
    gLicense.addEventListener('change', refreshCreate);
    field(gPackageBox, 'License', gLicense);
    gId = makeText('github.com/<owner>/<name>');
    field(gPackageBox, 'Id', gId);
    gAuthor = makeText('Your name');
    field(gPackageBox, 'Author', gAuthor);
    gDescription = makeText('One line on what the package does');
    field(gPackageBox, 'Description', gDescription);
    LBox.appendChild(gPackageBox);

    LFolderRow = document.createElement('div');
    LFolderRow.className = 'np-folder';
    gParent = document.createElement('input');
    gParent.className = 'np-input';
    gParent.type = 'text';
    gParent.spellcheck = false;
    gParent.placeholder = 'The folder the project folder goes in';
    gBrowse = makeButton('np-button', 'Browse...', browse);
    gParent.addEventListener('input', refreshOutput);
    LFolderRow.appendChild(gParent);
    LFolderRow.appendChild(gBrowse);
    field(LBox, 'Create in', LFolderRow);

    // Where builds go: inside the project folder (adam refuses one outside it)
    gOutput = document.createElement('input');
    gOutput.className = 'np-input';
    gOutput.type = 'text';
    gOutput.spellcheck = false;
    gOutput.placeholder = 'The project folder\'s output folder';
    gOutput.addEventListener('input', function () {
      // Cleared: it follows Create in and Name again
      gOutputEdited = gOutput.value.trim() !== '';
      if (!gOutputEdited) {
        refreshOutput();
      }
    });
    field(LBox, 'Output folder', gOutput);

    gError = document.createElement('pre');
    gError.className = 'np-error hidden';
    LBox.appendChild(gError);

    LButtons = document.createElement('div');
    LButtons.className = 'np-buttons';
    gCancel = makeButton('np-button', 'Cancel', function () {
      close();
    });
    gCreate = makeButton('np-button np-primary', 'Create', create);
    LButtons.appendChild(gCancel);
    LButtons.appendChild(gCreate);
    LBox.appendChild(LButtons);

    gRoot.appendChild(LBox);
    // A press on the dimmed backdrop (not the box) closes
    gRoot.addEventListener('mousedown', function (AEvent) {
      if (AEvent.target === gRoot) {
        close();
      }
    });
    gRoot.addEventListener('keydown', function (AEvent) {
      if (AEvent.key === 'Escape') {
        AEvent.preventDefault();
        close();
      } else if (AEvent.key === 'Enter' && AEvent.target.tagName !== 'BUTTON') {
        // Enter on a button presses that button (its own click)
        AEvent.preventDefault();
        create();
      }
    });
  }

  function showError(AText) {
    gError.textContent = AText;
    gError.classList.toggle('hidden', AText === '');
  }

  // adam is running: nothing in the form can change or close it
  function setBusy(ABusy) {
    gBusy = ABusy;
    gName.disabled = ABusy;
    gKind.disabled = ABusy;
    gLicense.disabled = ABusy;
    gId.disabled = ABusy;
    gAuthor.disabled = ABusy;
    gDescription.disabled = ABusy;
    gParent.disabled = ABusy;
    gOutput.disabled = ABusy;
    gBrowse.disabled = ABusy;
    gCreate.disabled = ABusy;
    gCancel.disabled = ABusy;
    gCreate.textContent = ABusy ? 'Creating...' : 'Create';
    refreshCreate();
  }

  async function browse() {
    var LRes;

    if (gBusy) {
      return;
    }
    LRes = await window.host.pickProjectParent(gParent.value.trim());
    if (LRes && LRes.ok) {
      gParent.value = LRes.path;
      refreshOutput();
    }
    gParent.focus();
  }

  // The form's own checks first (adam checks the name's rules itself), then
  // main.js runs adam init; its answer stays in the dialog on a failure
  async function create() {
    var LName = gName.value.trim();
    var LParent = gParent.value.trim();
    var LOpts;
    var LMissing;
    var LRes;
    var LText;

    if (gBusy) {
      return;
    }
    if (LName === '') {
      showError('Type the project name.');
      gName.focus();
      return;
    }
    if (LParent === '') {
      showError('Pick the folder to make the project in (Browse...).');
      gParent.focus();
      return;
    }
    if (gOutput.value.trim() === '') {
      showError('Type the output folder.');
      gOutput.focus();
      return;
    }
    LOpts = { name: LName, kind: gKind.value, parent: LParent, output: gOutput.value.trim() };
    if (isPackage()) {
      LMissing = missingPackageField();
      if (LMissing !== '') {
        showError(LMissing);
        return;
      }
      LOpts.package = packageValues();
    }
    showError('');
    setBusy(true);
    try {
      LRes = await window.host.newProject(LOpts);
    } catch (AError) {
      LRes = { ok: false, error: 'New Project failed: ' + AError.message, output: '' };
    }
    setBusy(false);
    if (!LRes || !LRes.ok) {
      LText = (LRes && LRes.error) || 'New Project failed.';
      if (LRes && LRes.output) {
        LText += '\n\n' + LRes.output.trim();
      }
      showError(LText);
      gName.focus();
      return;
    }
    finish(LRes);
  }

  // Success: the dialog closes, then the caller opens the project
  function finish(ARes) {
    var LOnCreated = gOnCreated;

    gRoot.classList.add('hidden');
    gOnCreated = null;
    gOnClose = null;
    if (LOnCreated) {
      LOnCreated(ARes);
    }
  }

  function close() {
    var LOnClose = gOnClose;

    if (!isOpen() || gBusy) {
      return;
    }
    gRoot.classList.add('hidden');
    gOnCreated = null;
    gOnClose = null;
    if (LOnClose) {
      LOnClose();
    }
  }

  // AOnCreated(result): adam init made the project ({ root, main, folders,
  // output }); AOnClose: closed without one (the caller restores focus)
  async function open(AOnCreated, AOnClose) {
    var LParent;

    ensureDom();
    if (isOpen()) {
      return;
    }
    gOnCreated = AOnCreated || null;
    gOnClose = AOnClose || null;
    gName.value = '';
    gKind.value = ADAM_NP_KINDS[0].kind;
    gId.value = '';
    gAuthor.value = '';
    gDescription.value = '';
    showError('');
    setBusy(false);
    refreshKind();
    loadLicenses();
    // The folder starts where the last dialog was ('' = none yet)
    try {
      LParent = await window.host.projectDefaultParent();
    } catch (AError) {
      LParent = '';
    }
    gParent.value = typeof LParent === 'string' ? LParent : '';
    gOutputEdited = false;
    refreshOutput();
    gRoot.classList.remove('hidden');
    gName.focus();
  }

  return {
    open: open,
    close: close,
    isOpen: isOpen
  };
})();

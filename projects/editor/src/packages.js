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

  Adam Editor - packages (renderer): the Packages menu's commands, the
  PACKAGES pane under the explorer and the Add picker.

  The project is the active one, else the active file's own, in the explorer
  or not (main.js packagesRootFor, asked through window.host.projectOf). A verb (add / remove / update / restore / verify
  / export / clean) runs through the renderer's run hook, which is Build's
  channel (OUTPUT, Stop, build:exit); the pane and the picker read adam
  package's --json lines (window.host.packageQuery: list / tree / search).
  The pane shows the project's dependency tree (tree --json, from the cache
  alone); a graph the cache cannot give falls back to the declared
  dependencies (list --json), marked not restored. Right-click a top-level
  dependency: Update / Remove (main.js package:menu). The Add picker
  searches the package index as you type (search --json); Enter on a
  result adds that package by name, a typed folder or url is added as
  given (addLine); each result says who stands behind it, [official] or by
  <owner> (originOf). A problem saying that a package is not there gets a
  Restore packages button (problemFix), which restores the project of the
  problem's file. treeRows, addLine, originOf and problemFix are pure: no DOM
  is touched until init, so scripts\editor checks them headless.
*/
'use strict';

var AdamPackages = (function () {
  // The Add picker waits this long after a key before it searches the index
  var ADAM_PKG_SEARCH_DEBOUNCE_MS = 300;
  // adam's codes that a restore answers: the package is not in the cache, its
  // cached copy was damaged and set aside (Adam.Package.Resolve)
  var ADAM_PKG_RESTORE_CODES = ['PK0070', 'PK0105'];

  var gRun = null;
  var gActiveFile = '';
  var gProject = null;
  var gBody = null;
  var gTitle = null;
  var gCollapsed = false;
  // Bumped per refresh: an answer to an older one is dropped
  var gSeq = 0;
  var gSearchTimer = null;
  // The waiting search's resolve: a newer key answers it empty (the picker
  // drops an answer to an older query), so no promise is left pending
  var gSearchResolve = null;

  // ---- pure parts (headless) ----

  // tree --json's graph as the pane's rows, in the text's order: each
  // edge's package, its own edges under it the first time it is reached,
  // marked shared after that. [{ depth, alias, name, version, shared, top }]
  function treeRows(AJson) {
    var LRows = [];
    var LSeen = {};

    function walk(AEdges, ADepth) {
      var LIndex;
      var LEdge;
      var LNode;

      for (LIndex = 0; LIndex < AEdges.length; LIndex++) {
        LEdge = AEdges[LIndex];
        LNode = AJson.packages[LEdge.package];
        if (!LNode) {
          continue;
        }
        if (LSeen[LEdge.package]) {
          LRows.push({ depth: ADepth, alias: LEdge.alias, name: LNode.name,
            version: LNode.version, shared: true, top: ADepth === 0 });
        } else {
          LSeen[LEdge.package] = true;
          LRows.push({ depth: ADepth, alias: LEdge.alias, name: LNode.name,
            version: LNode.version, shared: false, top: ADepth === 0 });
          walk(Array.isArray(LNode.edges) ? LNode.edges : [], ADepth + 1);
        }
      }
    }

    if (!AJson || AJson.command !== 'tree' || !Array.isArray(AJson.edges) ||
        !Array.isArray(AJson.packages)) {
      return [];
    }
    walk(AJson.edges, 0);
    return LRows;
  }

  // What the Add picker does with AText: a folder, a url or a name with its
  // version (<name>@<version>, adam package add's form) is added as given
  // ({ verb: 'add', arg }), anything else is searched for in the index
  // ({ verb: 'search', arg }); '' searches the whole index
  function addLine(AText) {
    var LText = String(AText || '').trim();

    if (/^https:\/\//i.test(LText) || /^[a-z]:[\\\/]/i.test(LText) || LText.charAt(0) === '/' ||
        LText.charAt(0) === '.' || LText.indexOf('\\') >= 0 || /^[A-Za-z0-9_.-]+@\S+$/.test(LText)) {
      return { verb: 'add', arg: LText };
    }
    return { verb: 'search', arg: LText };
  }

  // The button of the PROBLEMS row of AItem ({ path, code, ... }): its text
  // and what a click runs; null when no package verb answers the problem
  function problemFix(AItem) {
    if (ADAM_PKG_RESTORE_CODES.indexOf(AItem.code) < 0) {
      return null;
    }
    return { text: 'Restore packages', run: function () {
      restoreFor(AItem.path);
    } };
  }

  // ---- the pane ----

  function byId(AId) {
    return document.getElementById(AId);
  }

  function emptyLine(AText) {
    var LRow = document.createElement('div');

    LRow.className = 'pane-empty';
    LRow.textContent = AText;
    return LRow;
  }

  function rowElement(ARow, AMissing) {
    var LRow = document.createElement('div');
    var LLabel = document.createElement('span');
    var LMark = document.createElement('span');

    LRow.className = 'pkg-row' + (ARow.top ? ' pkg-top' : '');
    LRow.style.paddingLeft = (12 + ARow.depth * 14) + 'px';
    LLabel.className = 'pkg-label';
    LLabel.textContent = ARow.alias === ARow.name || ARow.name === '' ? ARow.alias :
      ARow.alias + ' (' + ARow.name + ')';
    LMark.className = 'pkg-mark';
    if (AMissing) {
      LMark.textContent = 'not restored';
      LRow.classList.add('pkg-missing');
    } else if (ARow.shared) {
      LMark.textContent = ARow.version + ' shared';
    } else {
      LMark.textContent = ARow.version;
    }
    LRow.appendChild(LLabel);
    LRow.appendChild(LMark);
    LRow.title = ARow.top ? 'Right-click to update or remove ' + ARow.alias : '';
    if (ARow.top) {
      LRow.addEventListener('contextmenu', function (AEvent) {
        AEvent.preventDefault();
        window.host.packageMenu(ARow.alias);
      });
    }
    return LRow;
  }

  function show(AElements) {
    var LIndex;

    gBody.textContent = '';
    for (LIndex = 0; LIndex < AElements.length; LIndex++) {
      gBody.appendChild(AElements[LIndex]);
    }
  }

  // A build ended: it may have fetched the packages the pane shows as not
  // restored. A pane showing none asks nothing
  function refreshMissing() {
    if (gBody && gBody.querySelector('.pkg-missing')) {
      refresh();
    }
  }

  // The pane again for the active file's project: the tree, else the
  // declared dependencies marked not restored, else why there is nothing
  async function refresh() {
    var LSeq = ++gSeq;
    var LProject;
    var LRes;
    var LRows;
    var LList;
    var LElements = [];
    var LIndex;

    if (!gBody) {
      return;
    }
    try {
      LProject = gActiveFile !== '' ? await window.host.projectOf(gActiveFile) : null;
    } catch (AError) {
      LProject = null;
    }
    if (LSeq !== gSeq) {
      return;
    }
    gProject = LProject;
    gTitle.textContent = LProject ? 'PACKAGES: ' + LProject.name : 'PACKAGES';
    if (!LProject) {
      show([emptyLine('Open a file of a project to see its packages')]);
      return;
    }
    LRes = await window.host.packageQuery({ verb: 'tree', root: LProject.root });
    if (LSeq !== gSeq) {
      return;
    }
    if (LRes.ok && LRes.json) {
      LRows = treeRows(LRes.json);
      for (LIndex = 0; LIndex < LRows.length; LIndex++) {
        LElements.push(rowElement(LRows[LIndex], false));
      }
      show(LElements.length > 0 ? LElements : [emptyLine('No packages yet: Packages > Add Package...')]);
      return;
    }
    // The cache cannot give the graph: what project.toml declares, not restored
    LRes = await window.host.packageQuery({ verb: 'list', root: LProject.root });
    if (LSeq !== gSeq) {
      return;
    }
    LList = LRes.json && Array.isArray(LRes.json.dependencies) ? LRes.json.dependencies : [];
    for (LIndex = 0; LIndex < LList.length; LIndex++) {
      LElements.push(rowElement({ depth: 0, alias: LList[LIndex].alias, name: '',
        version: '', shared: false, top: true }, true));
    }
    if (LElements.length === 0) {
      LElements.push(emptyLine(LRes.error || 'adam could not read the packages of ' + LProject.name));
    } else {
      LElements.push(emptyLine('Packages > Restore fetches them'));
    }
    show(LElements);
  }

  function setCollapsed(ACollapsed) {
    gCollapsed = ACollapsed;
    byId('packages').classList.toggle('collapsed', ACollapsed);
    byId('packages-toggle').innerHTML = ACollapsed ? '&#8963;' : '&#8964;';
    byId('packages-toggle').title = ACollapsed ? 'Show packages' : 'Hide packages';
  }

  // ---- commands ----

  function run(AVerb, AArg) {
    if (gRun) {
      gRun(AVerb, AArg || '', AVerb === 'clean' ? '' : gActiveFile);
    }
  }

  // The packages of APath's own project restored, whatever project is active
  function restoreFor(APath) {
    if (gRun) {
      gRun('restore', '', APath, true);
    }
  }

  // Remove / Update: pick a top-level dependency (Update offers every one too)
  async function pickDependency(AVerb) {
    var LProject;
    var LRes;
    var LEntries = [];
    var LList;
    var LIndex;

    LProject = gActiveFile !== '' ? await window.host.projectOf(gActiveFile) : null;
    if (!LProject) {
      run(AVerb, '');
      return;
    }
    LRes = await window.host.packageQuery({ verb: 'list', root: LProject.root });
    LList = LRes.json && Array.isArray(LRes.json.dependencies) ? LRes.json.dependencies : [];
    if (AVerb === 'update') {
      LEntries.push({ label: 'Every dependency', description: 'adam package update', alias: '' });
    }
    for (LIndex = 0; LIndex < LList.length; LIndex++) {
      LEntries.push({ label: LList[LIndex].alias,
        description: typeof LList[LIndex].version === 'string' ? LList[LIndex].version : 'not restored',
        alias: LList[LIndex].alias });
    }
    AdamQuickPick.open({
      placeholder: (AVerb === 'update' ? 'Update' : 'Remove') + ' which package of ' + LProject.name + '?',
      source: function (AQuery) {
        if (LEntries.length === 0) {
          return Promise.resolve({ message: LProject.name + ' has no packages' });
        }
        return Promise.resolve({ entries: AdamQuickPick.rank(LEntries, AQuery) });
      },
      onPick: function (AEntry) {
        run(AVerb, AEntry.alias);
      },
      onClose: function () {}
    });
  }

  // The Add picker: typing searches the index; a folder or url is added as given
  function pickAdd() {
    AdamQuickPick.open({
      placeholder: 'Search packages by name, or type a folder or https url to add',
      source: function (AQuery) {
        var LLine = addLine(AQuery);

        if (LLine.verb === 'add') {
          return Promise.resolve({ entries: [{ label: 'Add ' + LLine.arg,
            description: 'adam package add ' + LLine.arg, arg: LLine.arg }] });
        }
        // The index is asked once typing pauses: every key would be a download
        cancelSearch();
        return new Promise(function (AResolve) {
          gSearchResolve = AResolve;
          gSearchTimer = setTimeout(async function () {
            gSearchResolve = null;
            AResolve(await searchEntries(LLine.arg));
          }, ADAM_PKG_SEARCH_DEBOUNCE_MS);
        });
      },
      onPick: function (AEntry) {
        run('add', AEntry.arg);
      },
      onClose: function () {
        cancelSearch();
      }
    });
  }

  // A search still waiting for typing to pause is dropped, its promise
  // answered empty
  function cancelSearch() {
    var LResolve = gSearchResolve;

    clearTimeout(gSearchTimer);
    gSearchTimer = null;
    gSearchResolve = null;
    if (LResolve) {
      LResolve({ entries: [] });
    }
  }

  // Who stands behind a search result, as adam package search says it: the
  // maintainers' own packages are [official], every other one is by its owner
  function originOf(AResult) {
    if (AResult.official === true) {
      return ' [official]';
    }
    if (typeof AResult.owner === 'string' && AResult.owner !== '') {
      return ' by ' + AResult.owner;
    }
    return '';
  }

  // search --json's results as picker entries (the name a pick adds), the
  // official packages first as search lists them
  async function searchEntries(AText) {
    var LRes;
    var LResults;
    var LEntries = [];
    var LIndex;

    try {
      LRes = await window.host.packageQuery({ verb: 'search', text: AText });
    } catch (AError) {
      return { message: 'Search failed: ' + AError.message };
    }
    if (!LRes.ok || !LRes.json) {
      return { message: LRes.error || firstReport(LRes.json) || 'The package index could not be read' };
    }
    LResults = Array.isArray(LRes.json.results) ? LRes.json.results : [];
    for (LIndex = 0; LIndex < LResults.length; LIndex++) {
      LEntries.push({ label: LResults[LIndex].name + ' ' + LResults[LIndex].version +
        originOf(LResults[LIndex]), description: LResults[LIndex].description,
        arg: LResults[LIndex].name });
    }
    if (LEntries.length === 0) {
      return { message: AText === '' ? 'The package index lists no package yet' :
        'No package in the index matches \'' + AText + '\'' };
    }
    return { entries: LEntries };
  }

  // The first report's text of a --json line ('' none)
  function firstReport(AJson) {
    if (AJson && Array.isArray(AJson.reports) && AJson.reports.length > 0) {
      return AJson.reports[0].code + ': ' + AJson.reports[0].message;
    }
    return '';
  }

  // A Packages menu command (main.js menu: packageAdd ...)
  function onMenu(ACommand) {
    if (ACommand === 'packageAdd') {
      pickAdd();
    } else if (ACommand === 'packageRemove') {
      pickDependency('remove');
    } else if (ACommand === 'packageUpdate') {
      pickDependency('update');
    } else if (ACommand === 'packageRestore') {
      run('restore', '');
    } else if (ACommand === 'packageVerify') {
      run('verify', '');
    } else if (ACommand === 'packageExport') {
      run('export', '');
    } else if (ACommand === 'packageClean') {
      run('clean', '');
    }
  }

  // AOpts = { run(verb, arg, file, own) }: the renderer's hook onto Build's
  // channel (own: the file's own project, not the active one)
  function init(AOpts) {
    gRun = AOpts.run;
    gBody = byId('packages-body');
    gTitle = byId('packages-title');
    byId('packages-add').addEventListener('click', pickAdd);
    byId('packages-refresh').addEventListener('click', refresh);
    byId('packages-toggle').addEventListener('click', function () {
      setCollapsed(!gCollapsed);
    });
    // A dependency's right-click menu answers here
    window.host.onPackageCommand(function (ACommand) {
      if (ACommand && (ACommand.verb === 'update' || ACommand.verb === 'remove')) {
        run(ACommand.verb, ACommand.alias);
      }
    });
    // project.toml changed (adam info asked again): the pane follows
    window.host.onProjectsChanged(function () {
      refresh();
    });
    // The active project set or cleared (main's project:of takes it first)
    window.host.onBuildContext(function () {
      refresh();
    });
    refresh();
  }

  // The active tab's file changed: the pane follows its project
  function setActiveFile(APath) {
    var LPath = typeof APath === 'string' ? APath : '';

    if (LPath !== gActiveFile) {
      gActiveFile = LPath;
      refresh();
    }
  }

  return {
    init: init,
    onMenu: onMenu,
    refresh: refresh,
    refreshMissing: refreshMissing,
    setActiveFile: setActiveFile,
    treeRows: treeRows,
    addLine: addLine,
    originOf: originOf,
    problemFix: problemFix
  };
})();


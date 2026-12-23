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

  Adam Editor - preload bridge.

  The only surface the renderer sees: window.host. Every call is a narrow
  IPC request; no Node API reaches the page.
*/
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('host', {
  // 'win32' / 'linux': the window's code picks its path rules by it (src/linux.js)
  platform: process.platform,
  openFile: () => ipcRenderer.invoke('file:open'),
  saveFile: (AFilename, AText) => ipcRenderer.invoke('file:save', AFilename, AText),
  saveFileAs: (AText, ASuggested) => ipcRenderer.invoke('file:saveAs', AText, ASuggested),
  renameFile: (AFilename) => ipcRenderer.invoke('file:rename', AFilename),
  // the command-line files' paths: at start, then the ones a
  // second launch (editor.exe <files>) hands over
  initialFiles: () => ipcRenderer.invoke('file:initial'),
  onOpenFiles: (ACallback) => {
    ipcRenderer.on('file:openArgs', (AEvent, APaths) => ACallback(APaths));
  },
  readFile: (AFilename) => ipcRenderer.invoke('file:read', AFilename),
  // An image file ({ ok, path, url, bytes, error }; url = a data: URI), and
  // what a document's relative link names: the file ({ ok, path, error }) or
  // the image itself
  readImage: (AFilename) => ipcRenderer.invoke('image:read', AFilename),
  resolveLink: (AFrom, ARef) => ipcRenderer.invoke('link:resolve', AFrom, ARef),
  readLinkedImage: (AFrom, ARef) => ipcRenderer.invoke('link:image', AFrom, ARef),
  // A file's right-click menu (explorer, tab): its pick comes back as
  // { path, on }, the preview to open or to close
  fileMenu: (APath, APreviewOn) => ipcRenderer.send('file:menu', APath, APreviewOn),
  onPreviewCommand: (ACallback) => {
    ipcRenderer.on('preview:set', (AEvent, ACommand) => ACallback(ACommand));
  },
  // Explorer folders: each call resolves to { folders } = the whole list
  openFolder: () => ipcRenderer.invoke('folder:open'),
  closeFolder: (APath) => ipcRenderer.invoke('folder:close', APath),
  closeAllFolders: () => ipcRenderer.invoke('folders:closeAll'),
  folderList: () => ipcRenderer.invoke('folders:list'),
  // The explorer's open folders (roots included), the whole set each time
  setExplorerOpen: (AKeys) => ipcRenderer.send('explorer:open', AKeys),
  examplesFolder: () => ipcRenderer.invoke('folder:examples'),
  showExamples: (AOn) => ipcRenderer.invoke('examples:show', AOn),
  listFolder: (ADir) => ipcRenderer.invoke('folder:list', ADir),
  watchFolders: (ARoots) => ipcRenderer.invoke('folder:watch', ARoots),
  onFolderChanged: (ACallback) => {
    ipcRenderer.on('folder:changed', (AEvent, ADirs) => ACallback(ADirs));
  },
  // The open tabs' files, the whole set each time; changes come back as
  // [{ path, exists }]
  watchFiles: (AFiles) => ipcRenderer.invoke('file:watch', AFiles),
  onFileChanged: (ACallback) => {
    ipcRenderer.on('file:changed', (AEvent, AChanges) => ACallback(AChanges));
  },
  saveSession: (AFiles, AActive) => ipcRenderer.send('session:save', AFiles, AActive),
  loadSession: () => ipcRenderer.invoke('session:load'),
  saveBreakpoints: (AList) => ipcRenderer.send('breakpoints:save', AList),
  loadBreakpoints: () => ipcRenderer.invoke('breakpoints:load'),
  setDocState: (AState) => ipcRenderer.send('doc:state', AState),
  // About box data; an http(s) link opened in the default browser
  appInfo: () => ipcRenderer.invoke('app:info'),
  openUrl: (AUrl) => ipcRenderer.invoke('url:open', AUrl),
  // Adam's GitHub issues page in the browser, or a PROBLEMS row's own menu
  reportIssue: () => ipcRenderer.send('report:open'),
  problemMenu: () => ipcRenderer.send('problem:menu'),
  // The TERMINAL tab's copy / paste: the main process owns the clipboard
  clipboardWrite: (AText) => ipcRenderer.send('clipboard:write', AText),
  clipboardRead: () => ipcRenderer.invoke('clipboard:read'),
  terminalMenu: (AHasSelection) => ipcRenderer.send('terminal:menu', AHasSelection),
  onTerminalCommand: (ACallback) => {
    ipcRenderer.on('terminal:command', (AEvent, ACommand) => ACallback(ACommand));
  },
  // Layout + toolbar choices: { layout, build } once at boot, then each change
  getUiState: () => ipcRenderer.invoke('ui:get'),
  setLayout: (ALayout) => ipcRenderer.send('layout:set', ALayout),
  setBuildChoice: (AChoice) => ipcRenderer.send('build:choice', AChoice),
  popupMenu: (AX, AY) => ipcRenderer.send('menu:popup', AX, AY),
  onMenu: (ACallback) => {
    ipcRenderer.on('menu', (AEvent, ACommand) => ACallback(ACommand));
  },
  // Editor settings (data\settings.json): once at boot, then after each save
  // of it; settings:open asks the renderer to open the file in a tab
  getSettings: () => ipcRenderer.invoke('settings:get'),
  onSettingsChanged: (ACallback) => {
    ipcRenderer.on('settings:changed', (AEvent, ASettings) => ACallback(ASettings));
  },
  onSettingsOpen: (ACallback) => {
    ipcRenderer.on('settings:open', (AEvent, APath) => ACallback(APath));
  },
  buildStart: (AOpts) => ipcRenderer.invoke('build:start', AOpts),
  buildStop: () => ipcRenderer.invoke('build:stop'),
  onBuildOutput: (ACallback) => {
    ipcRenderer.on('build:output', (AEvent, AText) => ACallback(AText));
  },
  onBuildExit: (ACallback) => {
    ipcRenderer.on('build:exit', (AEvent, AInfo) => ACallback(AInfo));
  },
  // LSP: JSON-RPC objects both ways; main.js does the framing
  lspSend: (AMsg) => ipcRenderer.send('lsp:send', AMsg),
  lspState: () => ipcRenderer.invoke('lsp:state'),
  onLspMessage: (ACallback) => {
    ipcRenderer.on('lsp:message', (AEvent, AMsg) => ACallback(AMsg));
  },
  onLspState: (ACallback) => {
    ipcRenderer.on('lsp:state', (AEvent, AState) => ACallback(AState));
  },
  // DAP: protocol objects both ways; main.js does the framing and checks a
  // launch. dapStart runs the adapter for one session ({ ok, error })
  dapStart: () => ipcRenderer.invoke('dap:start'),
  dapSend: (AMsg) => ipcRenderer.send('dap:send', AMsg),
  dapStop: () => ipcRenderer.send('dap:stop'),
  dapState: () => ipcRenderer.invoke('dap:state'),
  // A dll source's host exe: remembered ('' = none), picked in main's own
  // dialog ({ ok, canceled, host, error }), forgotten
  dapHostFor: (ASource) => ipcRenderer.invoke('dap:hostFor', ASource),
  dapPickHost: (ASource) => ipcRenderer.invoke('dap:pickHost', ASource),
  dapForgetHost: (ASource) => ipcRenderer.invoke('dap:forgetHost', ASource),
  // Projects (main.js asks adam info): the list now, every change
  // after, the program a debug or run session launches for a file ({ ok, program,
  // error }), and File > New Project's dialog: its starting folder, Browse
  // ({ ok, path }), Create ({ name, kind, parent, package } -> { ok, root, main,
  // output, folders, error }), a package's licenses ({ ok, licenses, error })
  projectList: () => ipcRenderer.invoke('project:list'),
  projectDefaultParent: () => ipcRenderer.invoke('project:defaultParent'),
  pickProjectParent: (ACurrent) => ipcRenderer.invoke('project:pickParent', ACurrent),
  onProjectsChanged: (ACallback) => {
    ipcRenderer.on('project:changed', (AEvent, AList) => ACallback(AList));
  },
  projectDebugProgram: (ASource) => ipcRenderer.invoke('project:debugProgram', ASource),
  // The active project (his word s190): build:context = { activeRoot,
  // activeName, buildable } now and on every change; a project root's
  // right-click menu (Set as / Clear Active Project), shown by main
  buildContext: () => ipcRenderer.invoke('build:context'),
  onBuildContext: (ACallback) => {
    ipcRenderer.on('build:context', (AEvent, AContext) => ACallback(AContext));
  },
  projectRootMenu: (ARoot) => ipcRenderer.send('project:rootMenu', ARoot),
  newProject: (AOpts) => ipcRenderer.invoke('project:new', AOpts),
  projectLicenses: () => ipcRenderer.invoke('project:licenses'),
  // adam package: the panel's and the Add picker's --json reads ({ verb: list | tree |
  // search, root, text } -> { ok, json, error }); a verb runs through buildStart
  // ({ file, packageVerb, packageArg, ownProject }) as a build does
  packageQuery: (AOpts) => ipcRenderer.invoke('package:query', AOpts),
  // The PACKAGES pane: the project a file is in (null none), a dependency's
  // right-click menu, and its pick ({ verb: update | remove, alias })
  projectOf: (AFile) => ipcRenderer.invoke('project:of', AFile),
  packageMenu: (AAlias) => ipcRenderer.send('package:menu', AAlias),
  onPackageCommand: (ACallback) => {
    ipcRenderer.on('package:command', (AEvent, ACommand) => ACallback(ACommand));
  },
  onDapMessage: (ACallback) => {
    ipcRenderer.on('dap:message', (AEvent, AMsg) => ACallback(AMsg));
  },
  onDapState: (ACallback) => {
    ipcRenderer.on('dap:state', (AEvent, AState) => ACallback(AState));
  }
});

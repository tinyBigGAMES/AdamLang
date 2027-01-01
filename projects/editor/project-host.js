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

  Adam Editor - projects (main process side).

  A folder is a project when adam says so: `adam info <folder>` prints one
  JSON line (the compiler's own project load and checks, so the editor and
  the compiler never disagree on "valid"). This file runs that query and
  answers what the rest of main.js asks: which project holds a file, the
  adam line for Build / Pack in it, the program a debug or run session
  launches. A file's project is the one adam itself finds for it: the nearest
  project.toml from its folder up (projectRootAbove), whether or not the
  explorer shows that folder, so an example inside a package is its own
  project. Paths from adam ('/' form) are made native here, once.
*/
'use strict';

const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const HostLinux = require('./host-linux');

// The JSON format this file reads (adam info's "format", Adam.Driver.CLI);
// another one is no project
const ADAM_PROJECT_INFO_FORMAT = 1;
// A query that has not answered by then is no project (adam only reads
// one small file)
const ADAM_PROJECT_INFO_TIMEOUT_MS = 15000;
// The kinds project.toml names (Adam.Driver.Project)
const ADAM_PROJECT_KINDS = ['exe', 'dll', 'lib'];
// adam info's kind for a package folder ([package], no type or main): built
// by the projects that depend on it; its own test program is what runs
const ADAM_PACKAGE_KIND = 'package';
// The types adam init makes: a project's kinds and a package
const ADAM_INIT_KINDS = ADAM_PROJECT_KINDS.concat([ADAM_PACKAGE_KIND]);

// Windows paths compare case-insensitively
function pathKey(APath) {
  if (HostLinux.IS_LINUX) {
    // linux paths keep their case
    return HostLinux.pathKey(APath);
  }
  return path.resolve(APath).toLowerCase();
}

// One field of adam's JSON as a native path ('' when missing)
function nativePath(AValue) {
  return typeof AValue === 'string' && AValue !== '' ? path.resolve(AValue) : '';
}

// adam's reports, each { severity, code, message } (the location is
// project.toml itself when there is one)
function readReports(AJson) {
  const LReports = [];
  if (!Array.isArray(AJson.reports)) {
    return LReports;
  }
  for (const LItem of AJson.reports) {
    if (LItem && typeof LItem.message === 'string') {
      LReports.push({
        severity: typeof LItem.severity === 'string' ? LItem.severity : 'error',
        code: typeof LItem.code === 'string' ? LItem.code : '',
        message: LItem.message
      });
    }
  }
  return LReports;
}

// The answer for ARoot: { root, project, valid, file, name, kind, main,
// output, rez, package, packageId, version, tests, reports, error }.
// Anything adam did not say plainly (another format, a field missing, a
// kind it does not name) is no valid project. A package folder (kind
// package) has no main: tests is its test program ('' when it has none)
// A build's exe lands in output\bin\<triple>\<mode>: the DAP session
// finds it itself, so no bin field is read
function readInfo(ARoot, AJson) {
  const LInfo = {
    root: path.resolve(ARoot), project: false, valid: false, name: '', kind: '',
    file: '', main: '', output: '', rez: '', package: false, packageId: '', version: '',
    tests: '', reports: [], error: ''
  };
  let LMainNeeded;

  if (!AJson || AJson.format !== ADAM_PROJECT_INFO_FORMAT) {
    LInfo.error = 'adam info gave an unknown format';
    return LInfo;
  }
  LInfo.project = AJson.project === true;
  LInfo.reports = readReports(AJson);
  if (AJson.valid !== true) {
    return LInfo;
  }
  LInfo.name = typeof AJson.name === 'string' ? AJson.name : '';
  LInfo.package = AJson.package === true;
  if (LInfo.package) {
    // A package says so twice (package true, kind package): both or it is no valid answer
    LInfo.kind = AJson.kind === ADAM_PACKAGE_KIND ? ADAM_PACKAGE_KIND : '';
    LInfo.packageId = typeof AJson.package_id === 'string' ? AJson.package_id : '';
    LInfo.version = typeof AJson.version === 'string' ? AJson.version : '';
    LInfo.tests = nativePath(AJson.tests);
  } else {
    LInfo.kind = ADAM_PROJECT_KINDS.includes(AJson.kind) ? AJson.kind : '';
  }
  LInfo.main = nativePath(AJson.main);
  LInfo.output = nativePath(AJson.output);
  LInfo.file = nativePath(AJson.file);
  LInfo.rez = nativePath(AJson.rez);
  LMainNeeded = !LInfo.package;
  if (LInfo.name === '' || LInfo.kind === '' || (LMainNeeded && LInfo.main === '') ||
      LInfo.output === '' || (LInfo.package && LInfo.packageId === '')) {
    LInfo.error = 'adam info left out a field';
    return LInfo;
  }
  LInfo.valid = true;
  return LInfo;
}

// Asks adam (ACompiler) about ARoot; always resolves, never rejects: a
// failed query is a folder with no project, its reason in .error
function queryProjectInfo(ACompiler, ARoot) {
  return new Promise((AResolve) => {
    const LRoot = path.resolve(ARoot);
    try {
      execFile(ACompiler, ['info', LRoot],
        { windowsHide: true, timeout: ADAM_PROJECT_INFO_TIMEOUT_MS, encoding: 'utf8' },
        (AError, AStdout) => {
          let LJson = null;
          let LInfo;
          if (AError) {
            LInfo = readInfo(LRoot, null);
            LInfo.error = 'adam info failed: ' + AError.message;
            AResolve(LInfo);
            return;
          }
          try {
            LJson = JSON.parse(String(AStdout).trim());
          } catch (AParseError) {
            LInfo = readInfo(LRoot, null);
            LInfo.error = 'adam info printed no JSON: ' + AParseError.message;
            AResolve(LInfo);
            return;
          }
          AResolve(readInfo(LRoot, LJson));
        });
    } catch (AError) {
      const LInfo = readInfo(LRoot, null);
      LInfo.error = 'adam info did not start: ' + AError.message;
      AResolve(LInfo);
    }
  });
}

// The folder of the project AFile (an absolute path) is in, found as adam finds
// it: the nearest folder from the file's own up that holds a project.toml,
// whether or not the explorer shows it. '' = none
function projectRootAbove(AFile) {
  let LDir;
  let LUp;

  if (typeof AFile !== 'string' || !path.isAbsolute(AFile)) {
    return '';
  }
  LDir = path.dirname(AFile);
  while (!fs.existsSync(path.join(LDir, 'project.toml'))) {
    LUp = path.dirname(LDir);
    if (LUp === LDir) {
      return '';
    }
    LDir = LUp;
  }
  return LDir;
}

// The project AFile is in (projectRootAbove): its info from AProjects, the
// shown ones, else asked of adam (ACompiler). null = none. One whose
// project.toml does not load comes back with valid false and adam's reports:
// a project further up is never taken in its place
async function projectOf(ACompiler, AProjects, AFile) {
  const LRoot = projectRootAbove(AFile);
  let LInfo;

  if (LRoot === '') {
    return null;
  }
  LInfo = activeProjectOf(AProjects, LRoot);
  if (!LInfo) {
    LInfo = await queryProjectInfo(ACompiler, LRoot);
  }
  return LInfo;
}

// True when AFile (an absolute path) is the project.toml at ARoot
function isProjectFile(ARoot, AFile) {
  return pathKey(AFile) === pathKey(path.join(ARoot, 'project.toml'));
}

// What a debug or run session launches for AFile in AProject (projectFor's
// answer): the project's main module, a package's test program, or AFile
// itself with no project (null). { ok, program, error, label }, label naming
// the project for OUTPUT's first line ('' = none); a lib project, a package
// with no test program, or a project.toml that does not load has nothing to
// launch, and error says why
function debugProgramFor(AProject, AFile) {
  if (!AProject) {
    return { ok: true, program: AFile, error: '', label: '' };
  }
  if (!AProject.valid) {
    return { ok: false, program: '', error: invalidProjectText(AProject), label: '' };
  }
  return Object.assign(projectProgram(AProject), { label: projectLabel(AProject) });
}

// Why the project AInfo does not load: its project.toml and adam's reports on it
function invalidProjectText(AInfo) {
  const LReports = AInfo.reports.map((AReport) => AReport.code + ': ' + AReport.message);

  return path.join(AInfo.root, 'project.toml') + ' does not load: ' +
    (LReports.length > 0 ? LReports.join('\n') : AInfo.error);
}

// What OUTPUT's first line calls a build or run of AInfo
function projectLabel(AInfo) {
  return AInfo.package ? 'the tests of package ' + AInfo.name : 'project ' + AInfo.name;
}

// What a debug or run session launches for the project AInfo: its main
// module, a package's test program; a lib has nothing to launch
function projectProgram(AInfo) {
  const LInfo = AInfo;

  if (LInfo.kind === 'lib') {
    return { ok: false, program: '', error: 'Project ' + LInfo.name + ' is a lib: there is nothing to run or debug.' };
  }
  if (LInfo.package) {
    return packageProgram(LInfo);
  }
  return { ok: true, program: LInfo.main, error: '' };
}

// The package fields adam init <name> package needs, in its flags' order
const ADAM_INIT_PACKAGE_FIELDS = [
  { key: 'license', flag: '--license', text: 'License' },
  { key: 'id', flag: '--id', text: 'Id' },
  { key: 'author', flag: '--author', text: 'Author' },
  { key: 'description', flag: '--description', text: 'Description' }
];

// adam init's command line for a new project AName of type AKind
// (ADAM_INIT_KINDS) whose output folder is AOutput (a full path, '' adam's
// default; -o, adam keeps it relative to the project's folder and refuses
// one outside it); a package needs APackage's four fields (license, id,
// author, description), each one line and not empty: { args, error }, args
// null on a refusal. The values go to adam as given: adam checks their rules
function initArgs(AName, AKind, APackage, AOutput) {
  const LArgs = ['--no-banner', 'init', AName, AKind];
  const LOutput = typeof AOutput === 'string' ? AOutput.trim() : '';
  let LValue;

  if (!ADAM_INIT_KINDS.includes(AKind)) {
    return { args: null, error: 'Not a project type: ' + String(AKind) };
  }
  if (/[\r\n]/.test(LOutput) || LOutput.startsWith('-')) {
    return { args: null, error: 'Not an output folder: ' + JSON.stringify(LOutput) };
  }
  if (LOutput !== '') {
    LArgs.push('-o', LOutput);
  }
  if (AKind !== ADAM_PACKAGE_KIND) {
    return { args: LArgs, error: '' };
  }
  for (const LField of ADAM_INIT_PACKAGE_FIELDS) {
    LValue = APackage && typeof APackage[LField.key] === 'string' ? APackage[LField.key].trim() : '';
    if (LValue === '' || /[\r\n]/.test(LValue)) {
      return { args: null, error: 'A new package needs its ' + LField.text.toLowerCase() + '.' };
    }
    LArgs.push(LField.flag, LValue);
  }
  return { args: LArgs, error: '' };
}

// adam init --licenses' stdout as the license ids, in adam's order (Adam's
// own first): one per line, blank lines and CRs dropped
function licenseList(AStdout) {
  return String(AStdout).split('\n').map((ALine) => ALine.replace(/\r$/, '').trim())
    .filter((ALine) => ALine !== '');
}

// The adam package verbs the Packages menu and panel run, and the argument
// each takes after it (Adam.Package.Commands' PackageVerbArgument): add's
// folder, url or index name and remove's alias are required, update's alias
// may be given (none: every dependency), the others take none. clean works
// on the shared cache and names no project
const ADAM_PACKAGE_VERBS = {
  add: 'required', remove: 'required', update: 'optional', restore: 'none',
  verify: 'none', export: 'none', clean: 'none'
};
// The verbs whose --json line the panel and the Add picker read
const ADAM_PACKAGE_QUERIES = ['list', 'tree', 'search'];

// adam package's line for AVerb on the project at ARoot, AArg after the
// verb ('' none): { args, error }, args null on a refusal. The argument goes
// to adam as given (adam checks it); it is one line, never a flag
function packageArgs(AVerb, AArg, ARoot) {
  const LTakes = Object.prototype.hasOwnProperty.call(ADAM_PACKAGE_VERBS, AVerb) ?
    ADAM_PACKAGE_VERBS[AVerb] : '';
  const LArg = typeof AArg === 'string' ? AArg.trim() : '';
  const LArgs = ['package', AVerb];

  if (LTakes === '') {
    return { args: null, error: 'Not a package command: ' + String(AVerb) };
  }
  if (LArg !== '' && (LTakes === 'none' || /[\r\n]/.test(LArg) || LArg.startsWith('-'))) {
    return { args: null, error: 'adam package ' + AVerb + ' takes no ' + JSON.stringify(LArg) + '.' };
  }
  if (LArg === '' && LTakes === 'required') {
    return { args: null, error: 'adam package ' + AVerb + ' needs ' +
      (AVerb === 'add' ? 'a package name, folder or url.' : 'the dependency to remove.') };
  }
  if (LArg !== '') {
    LArgs.push(LArg);
  }
  if (AVerb !== 'clean') {
    if (typeof ARoot !== 'string' || !path.isAbsolute(ARoot)) {
      return { args: null, error: 'adam package ' + AVerb + ' needs a project.' };
    }
    LArgs.push('--project', ARoot);
  }
  return { args: LArgs, error: '' };
}

// adam package's --json line for a query (list / tree on the project at
// ARoot, search of AText in the index): { args, error }
function packageQueryArgs(AVerb, ARoot, AText) {
  const LText = typeof AText === 'string' ? AText.trim() : '';

  if (!ADAM_PACKAGE_QUERIES.includes(AVerb)) {
    return { args: null, error: 'Not a package query: ' + String(AVerb) };
  }
  if (AVerb === 'search') {
    if (/[\r\n]/.test(LText) || LText.startsWith('-')) {
      return { args: null, error: 'Not a search text: ' + JSON.stringify(LText) };
    }
    return { args: LText === '' ? ['package', 'search', '--json'] :
      ['package', 'search', LText, '--json'], error: '' };
  }
  if (typeof ARoot !== 'string' || !path.isAbsolute(ARoot)) {
    return { args: null, error: 'adam package ' + AVerb + ' needs a project.' };
  }
  return { args: ['package', AVerb, '--project', ARoot, '--json'], error: '' };
}

// A package's program: its test program, or { ok: false } naming what is
// missing (a package has no program of its own)
function packageProgram(AInfo) {
  if (AInfo.tests === '') {
    return {
      ok: false, program: '',
      error: 'Package ' + AInfo.name + ' has no test program to build or run.'
    };
  }
  return { ok: true, program: AInfo.tests, error: '' };
}

// THE ACTIVE PROJECT (his word s190): a shown project root the user picks;
// while it is set, Build / Run / Debug / Pack and the PACKAGES pane take it,
// whatever tab is active. The valid project of AProjects whose root is
// ARoot, null when none is set ('') or it is no longer a shown valid project
function activeProjectOf(AProjects, ARoot) {
  if (typeof ARoot !== 'string' || ARoot === '') {
    return null;
  }
  for (const LInfo of AProjects) {
    if (LInfo.valid && pathKey(LInfo.root) === pathKey(ARoot)) {
      return LInfo;
    }
  }
  return null;
}

// The project a build of AFile takes: the active one when set, else the
// one AFile is in (projectOf; null = none: AFile builds as itself)
async function projectFor(ACompiler, AProjects, AActiveRoot, AFile) {
  const LActive = activeProjectOf(AProjects, AActiveRoot);

  if (LActive) {
    return LActive;
  }
  return projectOf(ACompiler, AProjects, AFile);
}

// True when AFile is an Adam source by its name (.adam, any case)
function isAdamSource(AFile) {
  return typeof AFile === 'string' && path.isAbsolute(AFile) &&
    path.extname(AFile).toLowerCase() === '.adam';
}

// May Build / Run / Debug start (his word s190: a project.toml tab's Build
// must not be possible)? Yes while an active project is set; otherwise only
// for a saved .adam active tab (AFile). One rule: main.js applies it to its
// menu and the toolbar (build:context) and to buildArgs (keys)
function canBuild(AProjects, AActiveRoot, AFile) {
  if (activeProjectOf(AProjects, AActiveRoot)) {
    return true;
  }
  return isAdamSource(AFile);
}

module.exports = {
  queryProjectInfo, readInfo, projectOf, projectRootAbove, isProjectFile, debugProgramFor, packageProgram,
  projectProgram, projectLabel, activeProjectOf, projectFor, isAdamSource, canBuild,
  initArgs, licenseList, packageArgs, packageQueryArgs,
  ADAM_PROJECT_KINDS, ADAM_PACKAGE_KIND, ADAM_INIT_KINDS, ADAM_PACKAGE_VERBS
};

{*******************************************************************************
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
  USharedUnit.pas - a Delphi or FPC host and its scripts sharing a unit
  (GameShared.adam)

  adam cheader GameShared.adam -o ..\..\src writes GameShared.pas (and
  GameShared.h): HostLogRoutine, the routine type of what this host gives its
  scripts; GameStep, a wrapper calling the slot libAdam fills when a script is
  swapped in; GameShared_bind, which gives a context every name, slot and stub.
  A script that does not build leaves the live one in place; an entry called
  while no script is live ends the process (adam_entry_unbound) with its name.

  Run adam cheader first, then make a console program (.dpr or .lpr) whose main
  block calls RunSharedUnit(<the folder holding GameShared.adam>), with
  ..\..\src on its unit search path and adam.dll / libadam.so beside the exe
  (..\..\bin\<triple>).
*******************************************************************************}

unit USharedUnit;

{$IFDEF FPC}{$MODE DELPHIUNICODE}{$ENDIF}

interface

// The example: AFolder holds GameShared.adam (a script imports it)
procedure RunSharedUnit(const AFolder: string);

implementation

uses
  adam,
  GameShared;

const
  { CScript }
  // The script: it implements GameStep and calls the host's HostLog
  CScript: UTF8String =
    'module mem game;' + #10 +
    'import GameShared;' + #10 +
    'public func GameStep(const AValue: int32): int32;' + #10 +
    'begin' + #10 +
    '  HostLog("stepping");' + #10 +
    '  return AValue * 3;' + #10 +
    'end;' + #10 +
    'end.' + #10;

// GameShared's HostLog: the host's own routine a script calls
procedure HostLog(const AText: PAnsiChar); cdecl;
begin
  WriteLn('script says: ', AText);
end;

procedure RunSharedUnit(const AFolder: string);
var
  LContext: Int64;
  LFolder: UTF8String;
begin
  if not adam_init() then
  begin
    WriteLn('libAdam did not start');
  end
  else
  begin
    LContext := adam_context_new();
    // every name the scripts need, given once per context: this host's HostLog too
    GameShared_bind(LContext, HostLog);
    // where a script finds GameShared.adam
    LFolder := UTF8String(AFolder);
    adam_context_add_module_path(LContext, PAnsiChar(LFolder));
    if adam_context_build(LContext, 'game', PAnsiChar(CScript)) then
    begin
      adam_context_swap(LContext);
      // GameStep as any Pascal routine: its wrapper calls the slot
      WriteLn('GameStep(7) = ', GameStep(7));
    end
    else
    begin
      Write(adam_context_reports(LContext));
    end;
    adam_context_free(LContext);
    adam_shutdown();
  end;
end;

end.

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
  UScriptHello.pas - libAdam from Delphi or FPC: compile an Adam script from a
  string, run it

  adam.pas (..\..\src, written by adam beside adam.h) declares libAdam's C API
  from adam.dll / libadam.so. adam_init starts libAdam; a context holds what
  one host builds. The script is a `module mem` (compiled into memory, never
  to a file): adam_context_build compiles it, adam_context_swap makes it the
  live module, adam_context_get_symbol finds its routine, called through a
  typed routine (the routine is `clink`: its symbol is its plain name). A
  script that does not build leaves the live module as it was.

  Make a console program (.dpr or .lpr) whose main block calls RunScriptHello(),
  with ..\..\src on its unit search path and adam.dll / libadam.so beside the
  exe (..\..\bin\<triple>).
*******************************************************************************}

unit UScriptHello;

{$IFDEF FPC}{$MODE DELPHIUNICODE}{$ENDIF}

interface

// The example: build the script, call it, try a broken one
procedure RunScriptHello();

implementation

uses
  adam;

const
  { CScript }
  // The script: a mem module with one routine Pascal calls by its plain name
  CScript: UTF8String =
    'module mem hello;' + #10 +
    'public func clink Greet(const ATimes: int32): int32;' + #10 +
    'var' + #10 +
    '  LI: int32;' + #10 +
    'begin' + #10 +
    '  for LI := 1 to ATimes do' + #10 +
    '    println("hello from Adam, {}", LI);' + #10 +
    '  end;' + #10 +
    '  return ATimes * 2;' + #10 +
    'end;' + #10 +
    'end.' + #10;

  { CBroken }
  // A script with a mistake: it does not build, and the live module stays
  CBroken: UTF8String =
    'module mem hello;' + #10 +
    'begin' + #10 +
    '  Missing();' + #10 +
    'end.' + #10;

type
  { TGreetRoutine }
  // Greet as Pascal calls it (C's convention)
  TGreetRoutine = function(const ATimes: Int32): Int32; cdecl;

// The live script's Greet called, then a broken script tried (the live one stays)
procedure DoRunScript(const AContext: Int64);
var
  LGreet: TGreetRoutine;
begin
  adam_context_swap(AContext);

  // its routine, by name, through a typed routine
  LGreet := TGreetRoutine(adam_context_get_symbol(AContext, 'Greet'));
  WriteLn('Greet(3) returned ', LGreet(3));

  // a broken script: the build fails, its reports say why, Greet still works
  if not adam_context_build(AContext, 'hello', PAnsiChar(CBroken)) then
  begin
    WriteLn('the broken script did not build:');
    Write(adam_context_reports(AContext));
  end;
  WriteLn('Greet(1) returned ', LGreet(1));
end;

procedure RunScriptHello();
var
  LContext: Int64;
begin
  if not adam_init() then
  begin
    WriteLn('libAdam did not start');
  end
  else
  begin
    LContext := adam_context_new();
    // compile the script into memory; built, it becomes the live module
    if adam_context_build(LContext, 'hello', PAnsiChar(CScript)) then
    begin
      DoRunScript(LContext);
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

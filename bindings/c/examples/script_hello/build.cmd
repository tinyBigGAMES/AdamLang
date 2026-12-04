@echo off

:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
:: Adam(tm) Programming Language                                             ::
::                                                                           ::
:: Copyright (c) 2026-present tinyBigGAMES(tm) LLC                           ::
:: All Rights Reserved.                                                      ::
::                                                                           ::
:: https://adamlang.org                                                      ::
::                                                                           ::
:: SPDX-License-Identifier: MPL-2.0                                          ::
::                                                                           ::
:: This Source Code Form is subject to the terms of the                      ::
:: Mozilla Public License, v. 2.0. If a copy of the MPL                      ::
:: was not distributed with this file, You can obtain one                    ::
:: at https://mozilla.org/MPL/2.0/.                                          ::
::---------------------------------------------------------------------------::
:: build.cmd - builds the script_hello C example on windows (zig cc) beside  ::
:: this file, with adam.dll copied beside it: run script_hello.exe           ::
:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::

rem ZIG: zig's exe (default zig on the PATH); the dll and its import library come from
rem ..\..\bin and ..\..\lib (repo\bindings\c), the headers from ..\..\src
setlocal
if "%ZIG%"=="" set ZIG=zig
set HERE=%~dp0
set BIND=%HERE%..\..
"%ZIG%" cc -target x86_64-windows-gnu -std=c11 -Wall -I"%BIND%\src" "%HERE%script_hello.c" "%BIND%\lib\x86_64-windows-gnu\libadam.dll.a" -o "%HERE%script_hello.exe"
if errorlevel 1 exit /b 1
copy /y "%BIND%\bin\x86_64-windows-gnu\adam.dll" "%HERE%adam.dll" >nul
echo built %HERE%script_hello.exe
endlocal

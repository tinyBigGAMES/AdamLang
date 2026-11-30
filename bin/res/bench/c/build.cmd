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
:: build.cmd -- rebuilds the C side of Adam's benchmark with your clang      ::
::                                                                           ::
:: The suite ships this exe prebuilt (bin\x86_64-windows-gnu\bench_c.exe),   ::
:: so running adam bench never needs it. Run it to check the C numbers with  ::
:: a compiler of your own: clang -O2 over every kernel's C twin, the same    ::
:: flags the shipped exe was built with. Needs clang on PATH (LLVM). The     ::
:: linux exe is rebuilt on linux by build.sh.                                ::
::                                                                           ::
:: Usage:   build.cmd                                                        ::
:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::

setlocal
cd /d "%~dp0"

where clang >nul 2>nul
if errorlevel 1 (
  echo build.cmd: clang is not on PATH. Install LLVM ^(https://llvm.org^) and open a new
  echo console, or keep the prebuilt bin\x86_64-windows-gnu\bench_c.exe ^(adam bench uses it^).
  exit /b 1
)

if not exist bin\x86_64-windows-gnu mkdir bin\x86_64-windows-gnu

rem every file named: clang takes no wildcard on Windows
clang -O2 -o bin\x86_64-windows-gnu\bench_c.exe bench.c fib.c sieve.c sort.c matmul.c nbody.c strings.c cvt.c spill.c pressure.c alloc.c collections.c closures.c generics.c parallel.c
if errorlevel 1 (
  echo build.cmd: clang failed.
  exit /b 1
)
echo build.cmd: built bin\x86_64-windows-gnu\bench_c.exe
exit /b 0

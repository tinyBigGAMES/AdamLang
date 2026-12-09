#!/bin/sh
###############################################################################
# Adam(tm) Programming Language
#
# Copyright (c) 2026-present tinyBigGAMES(tm) LLC
# All Rights Reserved.
#
# https://adamlang.org
#
# SPDX-License-Identifier: MPL-2.0
#
# This Source Code Form is subject to the terms of the
# Mozilla Public License, v. 2.0. If a copy of the MPL
# was not distributed with this file, You can obtain one
# at https://mozilla.org/MPL/2.0/.
# -----------------------------------------------------------------------------
# build.sh - builds the script_hello C example on linux beside this file,
# with libadam.so copied beside it: run ./script_hello
###############################################################################

# The C compiler: zig cc, else clang, else gcc, else cc (CC overrides); libadam.so comes from
# ../../bin (repo/bindings/c), the headers from ../../src
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
BIND="$HERE/../.."
if [ -z "$CC" ]; then
  if command -v zig >/dev/null 2>&1; then CC="zig cc"
  elif command -v clang >/dev/null 2>&1; then CC=clang
  elif command -v gcc >/dev/null 2>&1; then CC=gcc
  else CC=cc
  fi
fi
cp "$BIND/bin/x86_64-linux-gnu/libadam.so" "$HERE/libadam.so"
$CC -std=c11 -Wall -I"$BIND/src" "$HERE/script_hello.c" -L"$HERE" -ladam -Wl,-rpath,'$ORIGIN' -o "$HERE/script_hello"
echo "built $HERE/script_hello"

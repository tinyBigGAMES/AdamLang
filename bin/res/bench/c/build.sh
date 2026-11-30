#!/bin/sh
#############################################################################
# Adam(tm) Programming Language                                             #
#                                                                           #
# Copyright (c) 2026-present tinyBigGAMES(tm) LLC                           #
# All Rights Reserved.                                                      #
#                                                                           #
# https://adamlang.org                                                      #
#                                                                           #
# SPDX-License-Identifier: MPL-2.0                                          #
#                                                                           #
# This Source Code Form is subject to the terms of the                      #
# Mozilla Public License, v. 2.0. If a copy of the MPL                      #
# was not distributed with this file, You can obtain one                    #
# at https://mozilla.org/MPL/2.0/.                                          #
#---------------------------------------------------------------------------#
# build.sh -- rebuilds the C side of Adam's benchmark with your clang       #
#                                                                           #
# The suite ships this exe prebuilt (bin/x86_64-linux-gnu/bench_c), so      #
# running adam bench never needs it. Run it to check the C numbers with a   #
# compiler of your own: clang -O2 over every kernel's C twin (pthread and   #
# libm linked), the same flags the shipped exe was built with.              #
# Needs clang on PATH. The windows exe is rebuilt on windows by build.cmd.  #
#                                                                           #
# Usage:   ./build.sh                                                       #
#############################################################################

cd "$(dirname "$0")" || exit 1

if ! command -v clang >/dev/null 2>&1; then
  echo "build.sh: clang is not on PATH. Install it (e.g. your distro's clang package),"
  echo "or keep the prebuilt bin/x86_64-linux-gnu/bench_c (adam bench uses it)."
  exit 1
fi

mkdir -p bin/x86_64-linux-gnu

# every file named, the same list as build.cmd
if ! clang -O2 -o bin/x86_64-linux-gnu/bench_c bench.c fib.c sieve.c sort.c matmul.c \
  nbody.c strings.c cvt.c spill.c pressure.c alloc.c collections.c closures.c generics.c \
  parallel.c -lpthread -lm; then
  echo "build.sh: clang failed."
  exit 1
fi
echo "build.sh: built bin/x86_64-linux-gnu/bench_c"

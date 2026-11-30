/*******************************************************************************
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
  fib.c - C twin of Bench.Fib: naive recursive Fibonacci of 32.
*******************************************************************************/

#include "kernels.h"

#define FIB_N 32

/* volatile: read at run time, so the compiler cannot fold fib(32) to its value */
static volatile int64_t fib_n;

static int64_t fib(int64_t n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); }

void fib_setup(void) { fib_n = FIB_N; }

int64_t fib_kernel(void) { return fib(fib_n); }

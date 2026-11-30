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
  spill.c - C twin of Bench.Spill: ten live values across an indirect
  call, twenty million times.
*******************************************************************************/

#include <stdio.h>
#include "kernels.h"

#define SPILL_N 20000000

static int64_t spill_one;
/* volatile: set at run time, so the compiler cannot see through the call */
static int64_t (*volatile spill_step)(int64_t);

static int64_t step(int64_t x) {
  if (x < 0) fflush(stdout);
  return x + spill_one;
}

void spill_setup(void) { spill_one = 1; spill_step = step; }

int64_t spill_kernel(void) {
  int64_t a = 0, b = 0;
  double x1 = 0, x2 = 0, x3 = 0, x4 = 0, x5 = 0, x6 = 0, x7 = 0, x8 = 0;
  for (int64_t i = 1; i <= SPILL_N; i++) {
    a = spill_step(a);
    b += i;
    x1 += 0.5;
    x2 += x1;
    x3 += 0.25;
    x4 += x3;
    x5 += 0.125;
    x6 += x5;
    x7 += 1.0;
    x8 += x7;
  }
  return a + b + (int64_t)((x2 + x4 + x6 + x8) / 1000000.0);
}

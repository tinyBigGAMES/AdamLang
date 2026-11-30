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
  pressure.c - C twin of Bench.Pressure: twelve chained double sums live
  across an indirect call, twenty million times.
*******************************************************************************/

#include <stdio.h>
#include "kernels.h"

#define PRESSURE_N 20000000

static int64_t pressure_one;
/* volatile: set at run time, so the compiler cannot see through the call */
static int64_t (*volatile pressure_step)(int64_t);

static int64_t step(int64_t x) {
  if (x < 0) fflush(stdout);
  return x + pressure_one;
}

void pressure_setup(void) { pressure_one = 1; pressure_step = step; }

int64_t pressure_kernel(void) {
  int64_t a = 0;
  double x1 = 1.0, x2 = 0, x3 = 0, x4 = 0, x5 = 0, x6 = 0, x7 = 0, x8 = 0, x9 = 0, x10 = 0,
         x11 = 0, x12 = 0;
  for (int64_t i = 1; i <= PRESSURE_N; i++) {
    a = pressure_step(a);
    x1 += x12;
    x2 += x1;
    x3 += x2;
    x4 += x3;
    x5 += x4;
    x6 += x5;
    x7 += x6;
    x8 += x7;
    x9 += x8;
    x10 += x9;
    x11 += x10;
    x12 += x11;
  }
  /* the sums run to infinity: compared, never converted */
  return x12 > x1 ? a + 1 : a;
}

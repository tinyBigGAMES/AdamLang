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
  cvt.c - C twin of Bench.Cvt: int64 to double and a division,
  twenty million times.
*******************************************************************************/

#include "kernels.h"

#define CVT_N 20000000

int64_t cvt_kernel(void) {
  double total = 0.0;
  for (int64_t i = 1; i <= CVT_N; i++) total += (double)i / 3.0;
  return (int64_t)(total / 1000.0);
}

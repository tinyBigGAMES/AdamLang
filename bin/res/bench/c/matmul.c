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
  matmul.c - C twin of Bench.MatMul: a 200 x 200 float64 multiply.
*******************************************************************************/

#include <stdlib.h>
#include "kernels.h"

#define MAT_N 200

int64_t matmul_kernel(void) {
  double *a = malloc(MAT_N * MAT_N * sizeof(double));
  double *b = malloc(MAT_N * MAT_N * sizeof(double));
  double *c = malloc(MAT_N * MAT_N * sizeof(double));
  double total = 0.0;
  for (int64_t i = 0; i < MAT_N; i++) {
    for (int64_t j = 0; j < MAT_N; j++) {
      a[i * MAT_N + j] = (double)((i + j) % 7) * 0.5;
      b[i * MAT_N + j] = (double)((i * 3 + j) % 5) * 0.25;
    }
  }
  for (int64_t i = 0; i < MAT_N; i++) {
    for (int64_t j = 0; j < MAT_N; j++) {
      double sum = 0.0;
      for (int64_t k = 0; k < MAT_N; k++) sum += a[i * MAT_N + k] * b[k * MAT_N + j];
      c[i * MAT_N + j] = sum;
    }
  }
  for (int64_t i = 0; i < MAT_N * MAT_N; i++) total += c[i];
  free(a);
  free(b);
  free(c);
  return (int64_t)total;
}

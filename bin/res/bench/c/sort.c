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
  sort.c - C twin of Bench.Sort: quicksort of two million LCG values.
*******************************************************************************/

#include <stdlib.h>
#include "kernels.h"

#define SORT_N 2000000

static void quick_sort(int64_t *a, int64_t lo, int64_t hi) {
  int64_t i = lo, j = hi, pivot = a[(lo + hi) / 2], swap;
  while (i <= j) {
    while (a[i] < pivot) i++;
    while (a[j] > pivot) j--;
    if (i <= j) { swap = a[i]; a[i] = a[j]; a[j] = swap; i++; j--; }
  }
  if (lo < j) quick_sort(a, lo, j);
  if (i < hi) quick_sort(a, i, hi);
}

int64_t sort_kernel(void) {
  int64_t *data = malloc(SORT_N * sizeof(int64_t));
  int64_t seed = 12345, result;
  for (int64_t i = 0; i < SORT_N; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648LL;
    data[i] = seed;
  }
  quick_sort(data, 0, SORT_N - 1);
  for (int64_t i = 1; i < SORT_N; i++) {
    if (data[i - 1] > data[i]) { free(data); return -1; }
  }
  result = data[0] + data[SORT_N / 2] + data[SORT_N - 1];
  free(data);
  return result;
}

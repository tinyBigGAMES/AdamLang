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
  sieve.c - C twin of Bench.Sieve: the primes up to ten million.
*******************************************************************************/

#include <stdlib.h>
#include "kernels.h"

#define SIEVE_N 10000000

int64_t sieve_kernel(void) {
  unsigned char *flags = calloc(SIEVE_N + 1, 1);
  int64_t count = 0;
  for (int64_t i = 2; i <= SIEVE_N; i++) {
    if (!flags[i]) {
      count++;
      for (int64_t j = i * i; j <= SIEVE_N; j += i) flags[j] = 1;
    }
  }
  free(flags);
  return count;
}

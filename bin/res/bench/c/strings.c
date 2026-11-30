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
  strings.c - C twin of Bench.Strings: a million heap strings
  "item <i>;" built, measured and freed (Adam's are managed: allocated,
  ref counted and freed by the runtime).
*******************************************************************************/

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "kernels.h"

#define STRING_N 1000000

int64_t strings_kernel(void) {
  int64_t total = 0;
  for (int64_t i = 1; i <= STRING_N; i++) {
    char digits[24];
    int count = snprintf(digits, sizeof(digits), "%lld", (long long)i);
    /* "item " + digits + ";" in a fresh heap block, as Adam's concatenation makes one */
    char *line = malloc((size_t)count + 7);
    memcpy(line, "item ", 5);
    memcpy(line + 5, digits, (size_t)count);
    line[5 + count] = ';';
    line[6 + count] = '\0';
    total += (int64_t)strlen(line);
    free(line);
  }
  return total;
}

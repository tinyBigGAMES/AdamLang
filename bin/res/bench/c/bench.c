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
  bench.c - the C side of Adam's benchmark: every kernel's C twin timed
  the same way as bench.adam (one warmup, the best of the timed runs),
  printing the same line: `<name> us=<best microseconds> check=<checksum>`
  (` unstable` added when the runs disagree on the checksum).

  Usage: bench_c [<kernel> | all] [<runs>]   (default: all, 5 runs)
*******************************************************************************/

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "kernels.h"

#ifdef _WIN32
#include <windows.h>
static int64_t clock_now(void) {
  LARGE_INTEGER value;
  QueryPerformanceCounter(&value);
  return value.QuadPart;
}
static int64_t clock_frequency(void) {
  LARGE_INTEGER value;
  QueryPerformanceFrequency(&value);
  return value.QuadPart;
}
#else
#include <time.h>
static int64_t clock_now(void) {
  struct timespec now;
  clock_gettime(CLOCK_MONOTONIC, &now);
  return (int64_t)now.tv_sec * 1000000000 + now.tv_nsec;
}
static int64_t clock_frequency(void) { return 1000000000; }
#endif

#define BENCH_DEFAULT_RUNS 5
#define BENCH_EXIT_USAGE 2

typedef int64_t (*kernel_fn)(void);

static const char *wanted = "all";
static int64_t runs = BENCH_DEFAULT_RUNS;
static int found = 0;

/* Times kernel when wanted names it (or is "all") and prints its line */
static void measure(const char *name, kernel_fn kernel) {
  int64_t check, best = -1, frequency, whole, rest;
  int stable = 1;
  if (strcmp(wanted, "all") != 0 && strcmp(wanted, name) != 0) return;
  found = 1;
  check = kernel(); /* the warmup: its checksum is the one every timed run must match */
  for (int64_t run = 1; run <= runs; run++) {
    int64_t start = clock_now();
    int64_t result = kernel();
    int64_t ticks = clock_now() - start;
    if (result != check) stable = 0;
    if (best < 0 || ticks < best) best = ticks;
  }
  /* ticks to microseconds in two parts, as System.Bench does, so nothing overflows */
  frequency = clock_frequency();
  whole = best / frequency;
  rest = best % frequency;
  printf("%s us=%lld check=%lld%s\n", name,
         (long long)((whole * 1000000000 + rest * 1000000000 / frequency) / 1000),
         (long long)check, stable ? "" : " unstable");
}

int main(int argc, char **argv) {
  if (argc >= 2) wanted = argv[1];
  if (argc >= 3) {
    char *end;
    runs = strtoll(argv[2], &end, 10);
    if (*end != '\0' || runs < 1) {
      printf("bench_c: the run count must be a whole number above 0, got '%s'\n", argv[2]);
      return BENCH_EXIT_USAGE;
    }
  }
  /* inputs set at run time, so the compiler cannot fold a kernel's answer */
  fib_setup();
  spill_setup();
  pressure_setup();
  measure("fib", fib_kernel);
  measure("sieve", sieve_kernel);
  measure("sort", sort_kernel);
  measure("matmul", matmul_kernel);
  measure("nbody", nbody_kernel);
  measure("strings", strings_kernel);
  measure("cvt", cvt_kernel);
  measure("spill", spill_kernel);
  measure("pressure", pressure_kernel);
  measure("alloc", alloc_kernel);
  measure("collections", collections_kernel);
  measure("closures", closures_kernel);
  measure("generics", generics_kernel);
  measure("parallel", parallel_kernel);
  if (!found) {
    printf("bench_c: no kernel named '%s' (fib sieve sort matmul nbody strings cvt spill pressure alloc collections closures generics parallel, or all)\n", wanted);
    return BENCH_EXIT_USAGE;
  }
  return 0;
}

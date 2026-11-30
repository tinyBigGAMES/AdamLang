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
  closures.c - C twin of Bench.Closures: a closure as a function pointer
  plus a malloc'd environment; 200 step closures folded 20000 times each
  through the pointer, then 100000 counters made, called twice and freed.
*******************************************************************************/

#include <stdlib.h>
#include "kernels.h"

#define CLOS_STEPS 200
#define CLOS_FOLD_N 20000
#define CLOS_COUNTERS 100000

typedef struct {
  int64_t (*call)(void *env, int64_t x);
  void *env;
} closure;

typedef struct { int64_t k; } step_env;
typedef struct { int64_t count; } counter_env;

static int64_t step_call(void *env, int64_t x) {
  return (x * 31 + ((step_env *)env)->k) % 1000003;
}

static int64_t counter_call(void *env, int64_t x) {
  (void)x;
  ((counter_env *)env)->count++;
  return ((counter_env *)env)->count;
}

static closure make_step(int64_t k) {
  closure made;
  step_env *env = malloc(sizeof(step_env));
  env->k = k;
  made.call = step_call;
  made.env = env;
  return made;
}

static closure make_counter(int64_t start) {
  closure made;
  counter_env *env = malloc(sizeof(counter_env));
  env->count = start;
  made.call = counter_call;
  made.env = env;
  return made;
}

/* kept out of line: the call through the pointer is the work being measured */
__attribute__((noinline)) static int64_t fold(closure step, int64_t n) {
  int64_t acc = 0;
  for (int64_t i = 0; i < n; i++) acc = step.call(step.env, acc + i);
  return acc;
}

int64_t closures_kernel(void) {
  int64_t sum = 0;
  for (int64_t i = 1; i <= CLOS_STEPS; i++) {
    closure step = make_step(i);
    sum += fold(step, CLOS_FOLD_N);
    free(step.env);
  }
  for (int64_t i = 1; i <= CLOS_COUNTERS; i++) {
    closure counter = make_counter(i);
    sum += counter.call(counter.env, 0);
    sum += counter.call(counter.env, 0);
    free(counter.env);
  }
  return sum;
}

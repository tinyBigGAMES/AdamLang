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
  kernels.h - the C twins of res\bench\kernels: one function per kernel,
  each computing the same checksum as its Adam kernel.
*******************************************************************************/

#ifndef BENCH_KERNELS_H
#define BENCH_KERNELS_H

#include <stdint.h>

void fib_setup(void);
int64_t fib_kernel(void);
int64_t sieve_kernel(void);
int64_t sort_kernel(void);
int64_t matmul_kernel(void);
int64_t nbody_kernel(void);
int64_t strings_kernel(void);
int64_t cvt_kernel(void);
void spill_setup(void);
int64_t spill_kernel(void);
void pressure_setup(void);
int64_t pressure_kernel(void);
int64_t alloc_kernel(void);
int64_t collections_kernel(void);
int64_t closures_kernel(void);
int64_t generics_kernel(void);
int64_t parallel_kernel(void);

#endif

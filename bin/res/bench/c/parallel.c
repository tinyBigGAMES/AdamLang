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
  parallel.c - C twin of Bench.ForParallel: 64 chunks of 250000 integer
  mixes on one thread per processor (the calling thread one of them, as a
  for parallel), each worker pulling chunk numbers from a shared atomic
  counter and writing its chunk's own sum; summed after every thread ends.
*******************************************************************************/

#include <stdatomic.h>
#include "kernels.h"

#ifdef _WIN32
#include <windows.h>
#else
#include <pthread.h>
#include <unistd.h>
#endif

#define PAR_CHUNKS 64
#define PAR_CHUNK_N 250000

static int64_t parts[PAR_CHUNKS];
static atomic_llong next_chunk;

static int64_t chunk_sum(int64_t chunk) {
  int64_t acc = 0;
  for (int64_t i = chunk * PAR_CHUNK_N; i < (chunk + 1) * PAR_CHUNK_N; i++) {
    int64_t x = (i * i) % 1000003;
    acc += x ^ (i >> 3);
  }
  return acc;
}

/* one worker: takes the next chunk until none is left */
static void work(void) {
  for (;;) {
    int64_t chunk = atomic_fetch_add(&next_chunk, 1);
    if (chunk >= PAR_CHUNKS) return;
    parts[chunk] = chunk_sum(chunk);
  }
}

static int64_t processor_count(void) {
#ifdef _WIN32
  SYSTEM_INFO info;
  GetSystemInfo(&info);
  return (int64_t)info.dwNumberOfProcessors;
#else
  return (int64_t)sysconf(_SC_NPROCESSORS_ONLN);
#endif
}

#ifdef _WIN32
static DWORD WINAPI worker_main(LPVOID unused) { (void)unused; work(); return 0; }
#else
static void *worker_main(void *unused) { (void)unused; work(); return NULL; }
#endif

int64_t parallel_kernel(void) {
  int64_t workers = processor_count(), sum = 0;
  if (workers < 1) workers = 1;
  if (workers > PAR_CHUNKS) workers = PAR_CHUNKS;
  atomic_store(&next_chunk, 0);
  {
#ifdef _WIN32
    HANDLE threads[PAR_CHUNKS];
    for (int64_t w = 1; w < workers; w++) threads[w] = CreateThread(NULL, 0, worker_main, NULL, 0, NULL);
    work();
    for (int64_t w = 1; w < workers; w++) { WaitForSingleObject(threads[w], INFINITE); CloseHandle(threads[w]); }
#else
    pthread_t threads[PAR_CHUNKS];
    for (int64_t w = 1; w < workers; w++) pthread_create(&threads[w], NULL, worker_main, NULL);
    work();
    for (int64_t w = 1; w < workers; w++) pthread_join(threads[w], NULL);
#endif
  }
  for (int64_t i = 0; i < PAR_CHUNKS; i++) sum += parts[i];
  return sum;
}

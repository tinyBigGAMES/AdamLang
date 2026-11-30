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
  generics.c - C twin of Bench.Generics: one binary min-heap written once
  as a macro and stamped out for int64 and for a keyed item (C's form of
  a generic); 300000 values pushed into each and popped back in order.
*******************************************************************************/

#include <stdlib.h>
#include "kernels.h"

#define GEN_N 300000
#define GEN_FIRST_ROOM 16

typedef struct {
  int64_t key;
  int64_t id;
} keyed_item;

static int int_less(int64_t a, int64_t b) { return a < b; }

static int item_less(keyed_item a, keyed_item b) {
  if (a.key != b.key) return a.key < b.key;
  return a.id < b.id;
}

/* a min-heap of TYPE ordered by LESS, over a growing array */
#define DEFINE_HEAP(NAME, TYPE, LESS)                                          \
  typedef struct { TYPE *items; int64_t count; int64_t room; } NAME;           \
  static void NAME##_push(NAME *heap, TYPE item) {                             \
    int64_t at, parent;                                                        \
    TYPE swap;                                                                 \
    if (heap->count == heap->room) {                                           \
      heap->room = heap->room == 0 ? GEN_FIRST_ROOM : heap->room * 2;          \
      heap->items = realloc(heap->items, (size_t)heap->room * sizeof(TYPE));   \
    }                                                                          \
    at = heap->count++;                                                        \
    heap->items[at] = item;                                                    \
    while (at > 0) {                                                           \
      parent = (at - 1) / 2;                                                   \
      if (!LESS(heap->items[at], heap->items[parent])) break;                  \
      swap = heap->items[at];                                                  \
      heap->items[at] = heap->items[parent];                                   \
      heap->items[parent] = swap;                                              \
      at = parent;                                                             \
    }                                                                          \
  }                                                                            \
  static TYPE NAME##_pop(NAME *heap) {                                         \
    TYPE top = heap->items[0], swap;                                           \
    int64_t at = 0, child;                                                     \
    heap->count--;                                                             \
    if (heap->count > 0) {                                                     \
      heap->items[0] = heap->items[heap->count];                               \
      for (;;) {                                                               \
        child = at * 2 + 1;                                                    \
        if (child >= heap->count) break;                                       \
        if (child + 1 < heap->count &&                                         \
            LESS(heap->items[child + 1], heap->items[child])) child++;         \
        if (!LESS(heap->items[child], heap->items[at])) break;                 \
        swap = heap->items[at];                                                \
        heap->items[at] = heap->items[child];                                  \
        heap->items[child] = swap;                                             \
        at = child;                                                            \
      }                                                                        \
    }                                                                          \
    return top;                                                                \
  }

DEFINE_HEAP(int_heap, int64_t, int_less)
DEFINE_HEAP(item_heap, keyed_item, item_less)

int64_t generics_kernel(void) {
  int_heap ints = {NULL, 0, 0};
  item_heap items = {NULL, 0, 0};
  keyed_item item, prev_item = {0, 0};
  int64_t seed = 4242, value, prev = 0, sum = 0;
  for (int64_t i = 0; i < GEN_N; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648LL;
    int_heap_push(&ints, seed);
  }
  for (int64_t i = 0; i < GEN_N; i++) {
    value = int_heap_pop(&ints);
    if (value < prev) { free(ints.items); return -1; }
    prev = value;
    sum += (value % 1000003) * ((i % 13) + 1);
  }
  free(ints.items);
  seed = 4243;
  for (int64_t i = 0; i < GEN_N; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648LL;
    item.key = seed % 1000;
    item.id = i;
    item_heap_push(&items, item);
  }
  for (int64_t i = 0; i < GEN_N; i++) {
    item = item_heap_pop(&items);
    if (i > 0 && item_less(item, prev_item)) { free(items.items); return -1; }
    prev_item = item;
    sum += item.key * ((i % 13) + 1) + (item.id % 101);
  }
  free(items.items);
  return sum;
}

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
  collections.c - C twin of Bench.Collections: a growing int64 array (the
  List) and an open-addressing int64 -> int64 hash map (linear probing,
  backward-shift delete, doubled at half load) doing the same adds, puts,
  lookups and removes.
*******************************************************************************/

#include <stdlib.h>
#include "kernels.h"

#define COLL_LIST_N 1000000
#define COLL_PUTS 200000
#define COLL_KEYS 500000

typedef struct {
  int64_t *items;
  int64_t count;
  int64_t room;
} int_list;

static void list_add(int_list *list, int64_t item) {
  if (list->count == list->room) {
    list->room = list->room == 0 ? 16 : list->room * 2;
    list->items = realloc(list->items, (size_t)list->room * sizeof(int64_t));
  }
  list->items[list->count++] = item;
}

typedef struct {
  int64_t *keys;
  int64_t *values;
  unsigned char *used;
  int64_t mask;
  int64_t count;
} int_map;

static uint64_t hash_key(int64_t key) {
  uint64_t x = (uint64_t)key;
  x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
  x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
  return x ^ (x >> 31);
}

static void map_init(int_map *map, int64_t room) {
  map->keys = malloc((size_t)room * sizeof(int64_t));
  map->values = malloc((size_t)room * sizeof(int64_t));
  map->used = calloc((size_t)room, 1);
  map->mask = room - 1;
  map->count = 0;
}

static void map_free(int_map *map) {
  free(map->keys);
  free(map->values);
  free(map->used);
}

static int64_t map_slot(const int_map *map, int64_t key) {
  int64_t slot = (int64_t)(hash_key(key) & (uint64_t)map->mask);
  while (map->used[slot] && map->keys[slot] != key) slot = (slot + 1) & map->mask;
  return slot;
}

static void map_put(int_map *map, int64_t key, int64_t value);

static void map_grow(int_map *map) {
  int_map bigger;
  map_init(&bigger, (map->mask + 1) * 2);
  for (int64_t i = 0; i <= map->mask; i++) {
    if (map->used[i]) map_put(&bigger, map->keys[i], map->values[i]);
  }
  map_free(map);
  *map = bigger;
}

static void map_put(int_map *map, int64_t key, int64_t value) {
  int64_t slot;
  if ((map->count + 1) * 2 > map->mask + 1) map_grow(map);
  slot = map_slot(map, key);
  if (!map->used[slot]) {
    map->used[slot] = 1;
    map->keys[slot] = key;
    map->count++;
  }
  map->values[slot] = value;
}

static int map_try_get(const int_map *map, int64_t key, int64_t *value) {
  int64_t slot = map_slot(map, key);
  if (!map->used[slot]) return 0;
  *value = map->values[slot];
  return 1;
}

static void map_remove(int_map *map, int64_t key) {
  int64_t hole = map_slot(map, key), next;
  if (!map->used[hole]) return;
  map->used[hole] = 0;
  map->count--;
  /* backward shift: pull later entries of the run into the hole when their home allows */
  next = (hole + 1) & map->mask;
  while (map->used[next]) {
    int64_t home = (int64_t)(hash_key(map->keys[next]) & (uint64_t)map->mask);
    if (((next - home) & map->mask) >= ((next - hole) & map->mask)) {
      map->keys[hole] = map->keys[next];
      map->values[hole] = map->values[next];
      map->used[hole] = 1;
      map->used[next] = 0;
      hole = next;
    }
    next = (next + 1) & map->mask;
  }
}

int64_t collections_kernel(void) {
  int_list list = {NULL, 0, 0};
  int_map map;
  int64_t seed = 777, value, sum = 0, result;
  for (int64_t i = 0; i < COLL_LIST_N; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648LL;
    list_add(&list, seed);
  }
  for (int64_t i = 0; i < list.count; i++) sum += list.items[i];
  map_init(&map, 16);
  for (int64_t i = 0; i < COLL_PUTS; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648LL;
    map_put(&map, seed % COLL_KEYS, i);
  }
  for (int64_t i = 0; i < COLL_KEYS; i++) {
    if (map_try_get(&map, i, &value)) sum += value + i;
  }
  for (int64_t i = 0; i < COLL_KEYS; i += 2) map_remove(&map, i);
  result = sum + map.count * 7;
  map_free(&map);
  free(list.items);
  return result;
}

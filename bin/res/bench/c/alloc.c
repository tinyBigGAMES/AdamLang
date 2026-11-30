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
  alloc.c - C twin of Bench.AllocRef: binary trees (depths 4 to 14), every
  node malloc'd, every tree freed after its check.
*******************************************************************************/

#include <stdlib.h>
#include "kernels.h"

#define ALLOC_MIN_DEPTH 4
#define ALLOC_MAX_DEPTH 14

typedef struct tree_node {
  struct tree_node *left;
  struct tree_node *right;
} tree_node;

static tree_node *build(int64_t depth) {
  tree_node *node = malloc(sizeof(tree_node));
  node->left = NULL;
  node->right = NULL;
  if (depth > 0) {
    node->left = build(depth - 1);
    node->right = build(depth - 1);
  }
  return node;
}

static int64_t check(const tree_node *node) {
  if (node->left == NULL) return 1;
  return 1 + check(node->left) + check(node->right);
}

static void release(tree_node *node) {
  if (node->left != NULL) {
    release(node->left);
    release(node->right);
  }
  free(node);
}

int64_t alloc_kernel(void) {
  int64_t total = 0;
  for (int64_t depth = ALLOC_MIN_DEPTH; depth <= ALLOC_MAX_DEPTH; depth += 2) {
    int64_t iterations = (int64_t)1 << (ALLOC_MAX_DEPTH - depth + ALLOC_MIN_DEPTH);
    for (int64_t i = 1; i <= iterations; i++) {
      tree_node *tree = build(depth);
      total += check(tree);
      release(tree);
    }
  }
  return total;
}

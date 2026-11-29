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
  mathkit.h - a small C header for the cimport example. It declares a few
  routines of the target's C library and carries what a header usually has
  around them: macros, an enum, a struct and static inline functions.
  adam cimport reads it through Examples.MathKit.C.cimport.toml.
*******************************************************************************/

#ifndef MATHKIT_H
#define MATHKIT_H

#include <stddef.h>

/* Object-like macros: each becomes a typed constant */
#define MATHKIT_VERSION 2
#define MATHKIT_NAME "mathkit"
#define MATHKIT_PI 3.14159265358979

/* A function-like macro: it becomes an Adam routine (generic: no type fixes it) */
#define MATHKIT_MAX(a, b) ((a) > (b) ? (a) : (b))

/* An enum: an alias of its integer type, each value a typed constant */
typedef enum mathkit_shape
{
  SHAPE_SQUARE,
  SHAPE_CIRCLE
} mathkit_shape;

/* A struct: a record laid out as C lays it out */
typedef struct mathkit_point
{
  double x;
  double y;
} mathkit_point;

/* Routines of the C library: each becomes an external clink routine */
int abs(int value);
double sqrt(double value);
double pow(double base, double exponent);
size_t strlen(const char *text);

/* Static inline functions: translated into Adam routines */
static inline double mathkit_distance(mathkit_point a, mathkit_point b)
{
  double dx = b.x - a.x;
  double dy = b.y - a.y;
  return sqrt(dx * dx + dy * dy);
}

static inline double mathkit_area(mathkit_shape shape, double size)
{
  if (shape == SHAPE_CIRCLE)
    return MATHKIT_PI * size * size;
  return size * size;
}

#endif

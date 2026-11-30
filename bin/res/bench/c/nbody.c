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
  nbody.c - C twin of Bench.NBody: five bodies, a million steps.
*******************************************************************************/

#include <math.h>
#include "kernels.h"

#define NBODY_STEPS 1000000

static double gx[5], gy[5], gz[5], gvx[5], gvy[5], gvz[5], gm[5];

int64_t nbody_kernel(void) {
  double dt = 0.001, total = 0.0;
  for (int i = 0; i < 5; i++) {
    gx[i] = (double)i;
    gy[i] = (double)i * 0.5;
    gz[i] = (double)i * -0.25;
    gvx[i] = gvy[i] = gvz[i] = 0.0;
    gm[i] = 1.0 + (double)i * 0.1;
  }
  for (int64_t step = 1; step <= NBODY_STEPS; step++) {
    for (int i = 0; i < 5; i++) {
      for (int j = 0; j < 5; j++) {
        if (i != j) {
          double dx = gx[j] - gx[i], dy = gy[j] - gy[i], dz = gz[j] - gz[i];
          double dist2 = dx * dx + dy * dy + dz * dz + 0.01;
          double inv = gm[j] * dt / (dist2 * sqrt(dist2));
          gvx[i] += dx * inv;
          gvy[i] += dy * inv;
          gvz[i] += dz * inv;
        }
      }
    }
    for (int i = 0; i < 5; i++) {
      gx[i] += gvx[i] * dt;
      gy[i] += gvy[i] * dt;
      gz[i] += gvz[i] * dt;
    }
  }
  for (int i = 0; i < 5; i++) total += gx[i] + gy[i] + gz[i];
  return (int64_t)(total * 1000.0);
}

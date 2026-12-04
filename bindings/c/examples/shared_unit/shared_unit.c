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
  shared_unit.c - a C host and its scripts sharing a unit (GameShared.adam)

  adam cheader GameShared.adam writes GameShared.h (build.cmd / build.sh run it
  first): HostLog as the declaration this file defines, GameStep as a slot
  libAdam fills when a script is swapped in, with an inline caller of its
  name, and GameShared_bind, which gives a context every one of them. The one
  C file that defines ADAM_IMPLEMENTATION before the include gets their
  definitions. A script that does not build leaves the live one in place; an
  entry called while no script is live ends the process (adam_entry_unbound)
  with its name. Argument 1: the folder holding GameShared.adam.
*******************************************************************************/

#include <stdio.h>
#include "adam.h"
#define ADAM_IMPLEMENTATION
#include "GameShared.h"

/* GameShared's HostLog: the host's own routine a script calls */
void HostLog(const char *AText)
{
  printf("script says: %s\n", AText);
}

/* The script: it implements GameStep and calls the host's HostLog */
static const char *GScript =
  "module mem game;\n"
  "import GameShared;\n"
  "public func GameStep(const AValue: int32): int32;\n"
  "begin\n"
  "  HostLog(\"stepping\");\n"
  "  return AValue * 3;\n"
  "end;\n"
  "end.\n";

int main(int argc, char **argv)
{
  int64_t LContext;

  if (!adam_init()) {
    printf("libAdam did not start\n");
    return 1;
  }
  LContext = adam_context_new();
  /* every HostLog / GameStep name the scripts need, given once per context */
  GameShared_bind(LContext);
  /* where a script finds GameShared.adam */
  if (argc > 1) {
    adam_context_add_module_path(LContext, argv[1]);
  }
  if (!adam_context_build(LContext, "game", GScript)) {
    printf("%s", adam_context_reports(LContext));
    return 1;
  }
  adam_context_swap(LContext);
  /* GameStep as any C function: its inline caller goes through the slot */
  printf("GameStep(7) = %d\n", GameStep(7));

  adam_context_free(LContext);
  adam_shutdown();
  return 0;
}

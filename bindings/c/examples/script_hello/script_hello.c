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
  script_hello.c - libAdam from C: compile an Adam script from a string, run it

  adam_init starts libAdam; a context holds what one host builds. The script is
  a `module mem` (compiled into memory, never to a file): adam_context_build
  compiles it, adam_context_swap makes it the context's live module, and
  adam_context_get_symbol finds its routine, called here through a typed
  function pointer (the routine is `clink`, so its symbol is its plain name).
  A script that does not build leaves the live module as it was, its reports
  saying why. Build: build.cmd (windows, zig cc) or build.sh (linux).
*******************************************************************************/

#include <stdio.h>
#include "adam.h"

/* The script: a mem module with one routine C calls by its plain name */
static const char *GScript =
  "module mem hello;\n"
  "public func clink Greet(const ATimes: int32): int32;\n"
  "var\n"
  "  LI: int32;\n"
  "begin\n"
  "  for LI := 1 to ATimes do\n"
  "    println(\"hello from Adam, {}\", LI);\n"
  "  end;\n"
  "  return ATimes * 2;\n"
  "end;\n"
  "end.\n";

/* A script with a mistake: it does not build, and the live module stays */
static const char *GBroken =
  "module mem hello;\n"
  "begin\n"
  "  Missing();\n"
  "end.\n";

/* Greet as C calls it */
typedef int32_t (*GreetFn)(int32_t ATimes);

int main(void)
{
  int64_t LContext;
  GreetFn LGreet;

  if (!adam_init()) {
    printf("libAdam did not start\n");
    return 1;
  }
  LContext = adam_context_new();

  /* compile the script into memory, then make it the live module */
  if (!adam_context_build(LContext, "hello", GScript)) {
    printf("%s", adam_context_reports(LContext));
    return 1;
  }
  adam_context_swap(LContext);

  /* its routine, by name, through a typed pointer */
  LGreet = (GreetFn)adam_context_get_symbol(LContext, "Greet");
  printf("Greet(3) returned %d\n", LGreet(3));

  /* a broken script: the build fails, its reports say why, Greet still works */
  if (!adam_context_build(LContext, "hello", GBroken)) {
    printf("the broken script did not build:\n%s", adam_context_reports(LContext));
  }
  printf("Greet(1) returned %d\n", LGreet(1));

  adam_context_free(LContext);
  adam_shutdown();
  return 0;
}

<!-- Written for Adam 0.8.0. Generated: an edit here is lost at the next release. -->

# Adam inside a running program

Use this to let a program compile Adam while it runs: scripts, mods, code swapped without a restart.
To call a library, or to be one, see [interop.md](interop.md) instead.

| The host is written in | Use |
| --- | --- |
| Adam | the unit `Adam.Embed` |
| C, C++, or Pascal | libAdam: `adam.h` or `adam.pas`, and its library |

## An Adam host

The script is a `module mem`. A small unit both sides import says what they share: `embed_game.adam` (below)

`embed_game.adam`: what a game host shares with the scripts it compiles at run time: Step is an `external mem entry`, a routine the host calls as declared and the held script implements.

```adam
module unit embed_game;

// One frame of the game, run by the held script; the running total it keeps
public func Step(const AFrame: int32): int64; external mem entry;

end.
```

A unit: it is built into the program that imports it.

The host builds the script from text, calls it and swaps in a new version: `embed_host.adam` (below)

`embed_host.adam`: a host compiling its game script from text at run time: it calls the script's Step as any routine, swaps in a new version whose kept total carries over, and keeps the working version when a new one does not build.

```adam
module exe embed_host;

import Adam.Embed, embed_game;

const
  // The first version: adds the frame to a total kept across versions
  V1_TEXT: string = R"(module mem game_v1;

import embed_game;

var
  GTotal: int64 = 0;
  keep;

public func Step(const AFrame: int32): int64;
begin
  GTotal := GTotal + AFrame;
  return GTotal;
end;

end.
)";

  // The second version: ten points a frame, the total it was handed kept
  V2_TEXT: string = R"(module mem game_v2;

import embed_game;

var
  GTotal: int64 = 0;
  keep;

public func Step(const AFrame: int32): int64;
begin
  GTotal := GTotal + AFrame * 10;
  return GTotal;
end;

end.
)";

  // A version with a mistake: it does not build, and the held version stays
  BROKEN_TEXT: string = R"(module mem game_v3;

begin
  Missing();
end.
)";

var
  LGame: ref EmbedContext;

begin
  LGame := ref EmbedContext();
  // Build compiles the text into memory as the pending version; Swap makes it the held one
  println("v1 built {}", LGame.Build("game_v1", V1_TEXT) and LGame.Swap());
  LGame.Initialize();
  println("Step(1) = {}", Step(1));
  println("Step(2) = {}", Step(2));
  // A hot reload: the same call now runs the new version, its total handed over
  println("v2 built {}", LGame.Build("game_v2", V2_TEXT) and LGame.Swap());
  LGame.Initialize();
  println("Step(3) = {}", Step(3));
  // LGame.Reports says why it failed; Step still runs v2
  println("broken built {}", LGame.Build("game_v3", BROKEN_TEXT));
  println("Step(4) = {}", Step(4));
  LGame.Finalize();
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
v1 built true
Step(1) = 1
Step(2) = 3
v2 built true
Step(3) = 33
broken built false
Step(4) = 73
```

- `external mem` marks what the script may use of the host. `external mem entry` marks a routine
  the script implements and the host calls.
- `Build` compiles, `Swap` puts the new one in place. A script that does not compile changes nothing:
  the old one keeps running, and the reports say why.
- `keep;` after a script's variable hands its value to the next version.
- Check a script without its host running: `adam check script.adam --host game.exe`.
- The script is built for the target of its host, whatever the machine.
- A whole host to read: `res/examples/embed/embed_arena.adam`, a game whose logic is a script. F5, or
  saving the script, compiles it again while the game runs.

## A C or Pascal host

Adam's release has a `bindings` folder beside `bin`. `bindings/c` and `bindings/pascal` each hold the header or unit
and two small programs: `script_hello` (a script from a string, swapped, a mistake reported) and
`shared_unit` (a shared unit through `adam cheader`). Start from `script_hello`. The calls are
`adam_init`, `adam_context_new`, `adam_context_build`, `adam_context_free` and `adam_shutdown`; `adam.h`
documents each one.

<!-- Written for Adam 0.8.0. Generated: an edit here is lost at the next release. -->

# Working on Adam

Adam is a systems language with its own compiler, linker and debugger, all written in Adam. This
file is for work on Adam itself: a compiler fix, a new feature, a std routine, a test. To write a
program *with* Adam, start a project, or make and publish a package, use
[the language guide](skills/adam/SKILL.md) instead. Read that guide here too before your first `.adam`
edit: Adam looks like Pascal and is not, and its first table lists the forms that are easy to get wrong.

## Where things are

| Folder | What it holds |
| --- | --- |
| `src` | The compiler, one unit a file. [src/README.md](src/README.md) has a line for every unit |
| `projects/adam` | The program module of `adam`; the units it is made of are in `src` |
| `projects/adamtest` | The test runner |
| `bin/res/runtime` | The runtime every program carries |
| `bin/res/libs/std` | The standard library |
| `bin/res/tests` | The tests, a folder an area |
| `bin/res/examples` | Programs that show the language and the library |

## Set up

Adam needs an Adam to build it, and git does not hold the compiler or the static libraries. A
release does.

1. Clone the repository.
2. Unzip the [latest release](https://github.com/tinyBigGAMES/AdamLang/releases/latest) for your host
   into the root of the clone.
3. Run `git restore .` in the clone, before you change anything. The zip carries the release's own
   `src`, tests and library, older than the clone's; without this step your pull request would undo
   the work done since.

## How a source file becomes a program

`Adam.Driver.Compiler` runs the steps in this order. To find where something goes wrong, find the
first step whose result is wrong.

| Step | Unit | Start at |
| --- | --- | --- |
| Text to tokens | `Adam.Compiler.Lexer` | `KindText` |
| Tokens to the tree | `Adam.Compiler.Parser` | `ParseProgramWith` |
| Names, types and rules, written into the tree | `Adam.Compiler.Semantics` | `CheckProgram` |
| Sizes and offsets | `Adam.Compiler.Layout` | `CheckLayouts` |
| Linker names | `Adam.Compiler.Symbols` | `NameSymbols` |
| The tree to SSA code, a unit at a time | `Adam.Backend.Lowering` | `LowerUnit` |
| The optimizer | `Adam.Opt.Pipeline` | `OptimizeModule` |
| SSA code to x86_64 | `Adam.X64.Arch` | `SelectFunction`, `AllocateFunction`, `EncodeFunction` |
| A unit's object, kept as its `.acu` | `Adam.Backend.Generate` | `GenerateObject` |
| The program, on Windows | `Adam.COFF.Linker` | `LinkImage` |
| The program, on Linux | `Adam.ELF.Linker` | `LinkELFImage` |

For the browser, `wasm64-none-js`, the last steps are others; everything before them is shared:

| Step | Unit | Start at |
| --- | --- | --- |
| SSA code to WebAssembly | `Adam.Wasm64.Arch` | `GenerateFunction` |
| The module | `Adam.Wasm.Linker` | `LinkWasmModule` |
| Its script and its page | `Adam.Wasm.Glue` | `ProgramFiles` |

The JavaScript every browser program carries is `bin/res/wasm`; a change there needs no compiler build.

## What it all rests on

- **The tree is the one truth.** A step writes what it finds into the tree's `Resolved...` fields
  (`Adam.Compiler.AST`), and later steps read them. If `Adam.Backend.Lowering` has to work out what a
  name or a type means, the fix belongs in `Adam.Compiler.Semantics`.
- **Units depend downward only.** The parts for the processor, for each system's calls and for each
  file format never use one another; `Adam.Backend.Parts` is where they meet. Nothing above them asks
  which system it is on.
- **Compiled units are kept.** Each unit's `.acu` file holds its tree and its code, and the next build
  takes it if nothing changed. When you change what one can hold (a value of `NodeKind`, `NodeRole`,
  `Intrinsic` or `RuntimeRoutine`, a field of the tree), raise `ADAM_ACU_FORMAT_VERSION` in
  `Adam.ACU.Format` and add your line to the comment above it. Otherwise old files are read as new ones.
- **The compiler builds itself.** The installed `adam` builds stage A from your source, A builds B, B
  builds C, and B and C must be the same to the byte. So the output holds no time, no address and no
  hash order.

## Where a fact lives

| To find | Look in | At |
| --- | --- | --- |
| A keyword | `Adam.Compiler.Lexer` | `TokenKind`, `KindText` |
| A word that is special only in its place | `Adam.Compiler.Lexer` | `ContextWord` |
| A built-in routine | `Adam.Compiler.Lexer` | `IntrinsicRow` |
| A directive | `Adam.Compiler.Lexer` | `DirectiveRow` |
| The words of an error | `Adam.Core.Messages` | `ADAM_MSG_SEMANTICS_SIZE_OF_VALUE` and its like |
| A command or an option | `Adam.Driver.CLI` | `RunCommandLine` |
| Every ending and folder name, the version | `Adam.Core.Common` | `ADAM_MINOR_VERSION` and its like |

From an error to its code: search `src` for the code in quotes (`"SM0410"`). It is a constant, with its
meaning in the `///` line above it. Then search for that constant's name to find each place that
reports it.

In comments, `BNF` with a number is a section of the grammar: 1 programs and modules, 2 directives,
3 declarations, 4 types, 5 statements, 6 expressions, 7 built-in routines, 8 tests, 9 tokens,
10 generics, 11 code that runs while compiling. The grammar itself is `bin/res/docs/grammar.html`.
`DESIGN`, `PLAN` and short marks such as `M6` or `LX2` are the maintainers' own notes: they are not in
the repository, and you do not need them.

## The loop

One build of the compiler takes a minute or two. From `bin`, on Linux:

```text
./adam build ../projects/adam/src/adam.adam -o ../projects/adam/output/stageA
cp ../projects/adam/output/stageA/bin/x86_64-linux-gnu/debug/adam adam-dev
./adamtest -adam "$PWD/adam-dev" agg.agg_literal_index
```

On Windows:

```text
adam build ..\projects\adam\src\adam.adam -o ..\projects\adam\output\stageA
copy ..\projects\adam\output\stageA\bin\x86_64-windows-gnu\debug\adam.exe adam-dev.exe
adamtest -adam "%CD%\adam-dev.exe" agg.agg_literal_index
```

- The copy matters: an `adam` finds the runtime and the library in the `res` folder beside it. Git
  ignores the name `adam-dev`.
- Name your copy with -adam every time: with none, adamtest tests the installed release, not your change.
- A change in `bin/res/runtime` or `bin/res/libs/std` needs no compiler build: programs read them when
  they are built.
- To look inside: `adam build x.adam --emit-ir` writes the optimized SSA code beside the program, and
  `adam build x.adam -d` runs it in the debugger.
- `Adam.Compiler.Semantics` and `Adam.Backend.Lowering` are tens of thousands of lines. Search them;
  do not read them whole.

## A test

A test is a program in `bin/res/tests/<area>` with its expected output in a comment. Copy one that is
near yours. Its id is the folder and the file name, `agg.agg_literal_index`.

- **A fix comes with a test that fails before it.** Run it on the installed `adam` first and see it
  fail, then on yours.
- Give a `kind run` test the line `targets x86_64-windows-gnu x86_64-linux-gnu`. With no `targets`
  line it runs on the host you are on alone. A browser program's test says `targets wasm64-none-js`; they
  are in `bin/res/tests/wasm`.
- `SKIP` and `0 passed` prove nothing. Look for `PASS` with your test's id.
- A test of something a machine may lack (a graphics card) prints a line saying so, and its spec has
  `notrun <part of that line>`: it then counts as not run, never as failed.
- A refusal is tested too: `kind error`, and `// ERROR SM0410@15` on the line that must be refused.
- A new word, built-in or unit changes lists and counts in other tests. After a new word or built-in,
  run `lex.*`; after a new unit in the runtime, `suite.*`, `driver.*`, `linux.*`, `opt.*` and `ssa.*`.

## What bites

- **Written by a program, not by hand:** this file, `README.md`, `src/README.md` and `skills`; the
  library's units ending in `.C` (`adam cimport` writes them from `bin/res/cimport`) and those over
  what a browser has, such as `System.Web.DOM` (`adam webimport`, from `bin/res/webimport`); any file
  whose header says it is generated. Say in the pull request what should change there.
- **Line endings are kept as they are.** Most `.adam` files use CR LF; keep the ending the file has.
- **The compiler's source is built by the release.** So `src` cannot use a feature in the same
  pull request that adds it.
- **A line added to a library or runtime file moves the lines below it,** and some tests expect a line
  number there. Run the tests that name the file.
- The release leaves a few files git does not know. Stage your own files by name, never `git add -A`.

## Before the pull request

1. Run the tests of every area you touched, by name: `adamtest -adam <your copy> "agg.*"`.
2. For a change in `src`, run `build-adam` in `bin` (`build-adam.cmd` on Windows, `build-adam.sh` on
   Linux). It must end with `BUILD OK`, takes about half an hour, and replaces the installed `adam` with
   yours. Then `adamtest -all`, which can take longer.
3. A public routine of the library has its `///` text; the documentation is made from it.
4. Say in the pull request what was wrong, what you changed, and **what you ran**: the commands, the
   host, the counts. If you could not run something, say that. Never report a test you did not see pass.

A new feature or a change to the language starts as an issue, before the code.
[CONTRIBUTING.md](CONTRIBUTING.md) has the rest: style, licensing and how reviews go.

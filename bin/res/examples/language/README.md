# Adam language examples

Small, complete programs, one language feature (or one side of it) per file. Read the comments,
build it, run it, and the output confirms each step. Every file lists the exact output it prints
in its header (`EXPECT:`). The bigger demos live in the other folders under `examples`.

The folders follow the Language and C interop pages of the docs:

| Folder | Shows |
|---|---|
| modules | module kinds, imports, initialize and finalize |
| lexical | names, comments, numbers, strings and characters |
| declarations | constants, variables, parameters, forward declarations, overloads, inline routines |
| types | builtin types, choices, records, arrays, sets, pointers, routine types |
| objects | methods, init and done, interfaces, embeds, owners (ref / weak / own), operators, extend |
| generics | generic routines and types, constraints, the std collections |
| reflection | asking a type about itself while compiling, loops over its fields, asking while running, types found by name |
| metaprogramming | attributes that steer a serializer, types and routines written from a table, a console over a program's own types |
| closures | closure values, capture, routines and methods as values, C callbacks |
| statements | loops, match, defer, exceptions, sequences, ending a program |
| expressions | assignment, arithmetic, logic and bits, conversions, strings, objects |
| concurrency | tasks, parallel loops, locks, atomics |
| intrinsics | sizes and bits, names and hashes, text, the rest |
| directives | conditional code, predefined symbols, build settings, messages |
| testing | test blocks and asserts |
| external | binding C functions, symbol names, callbacks, variadics (variables, objects and extends of another binary: `projects\extern_host`) |
| linkage | clink and cpplink, overloads, parameters, variadics, generics |
| cimport | importing a C header into an Adam unit |
| projects | one project per type: a multi-unit exe, an exe with packed assets, a lib and a dll each used by an exe through `[deps]`, and a lib whose variable, object type and extend an exe binds by hand with `external` |

A folder's `units` subfolder holds the units its examples import. Each folder under `projects` is a project of its own (a `project.toml` and its `src`): build one with `adam build <folder> -r`, and pack `exe_assets` first with `adam pack <folder>`.

`cimport` holds a C header (`units\mathkit.h`), its import spec and the unit `adam cimport` wrote from them; write the unit again after changing either:

```text
adam cimport res\examples\language\cimport\units\Examples.MathKit.C.cimport.toml
```

Build and run one from the folder adam.exe is in:

```text
adam build res\examples\language\modules\modules_kinds.adam -r
adam build res\examples\language\modules\modules_kinds.adam -t x86_64-linux-gnu -r
```

<!-- Written for Adam 0.9.0. Generated: an edit here is lost at the next release. -->

# Making and publishing a package

A package is a folder of Adam units that other projects add with `adam package add`. To only *use*
one, see [projects.md](projects.md). A name such as `Greeting` below stands for your own.

## Make a package

```text
adam init Greeting package --license MIT --id github.com/you/Greeting --author "You" --description "Friendly greetings"
```

All four options are needed. `adam init --licenses` lists the licenses it has the text of. The id is
the address it is published at: `github.com/<your GitHub name>/<package name>`. Ask the user for that name
and for the author's. Without an answer, make the package with a placeholder and say so: the first lands in
`project.toml`, the second in `LICENSE` and the first lines of each `.adam` file. You get:

| File | What it is |
| --- | --- |
| `project.toml` | Name, version, license, and what goes into the package |
| `src/Greeting.adam` | The unit others import, with one routine to replace |
| `tests/Greeting_tests.adam` | Its tests |
| `examples/hello` | A project that uses the package, by its path `"../.."` |
| `docs/Greeting.md` | A page to fill in |
| `LICENSE` | The license, your name in it |

Then work in the folder:

```text
cd Greeting
adam build tests/Greeting_tests.adam -r     run the tests; the exit code is the number that failed
adam build examples/hello -r                run the example
```

- `adam build` alone is refused here (PJ0024): a package has no program of its own.
- Every unit's name starts with the package's: `Greeting`, `Greeting.Words`. Two packages can then
  never clash.
- Give each public routine its `///` text. It is what users see in their editor.
- To try it in a project of your own before it is published: `adam package add ../Greeting`. It is compiled at
  once, so an error in any of its units shows there as a `Not compiled now` line. Edit the package and the next
  build of the project compiles what the edit touched; no restore is needed.
- A unit that calls `ProjectPassword()` or has a `$R:` path is compiled again in every project: what it holds is
  the project's. Keep both out of a package's units.
- Under git, leave out `output/`, `dist/` and `.adam/`: adam makes them again.

## What goes in it

From its project.toml:

```text
[package]
schema = 1
id = "github.com/you/Greeting"
minimum_adam_version = "0.9.0"
license = "MIT"
description = "Friendly greetings"
paths = ["project.toml", "LICENSE", "src", "tests", "examples", "docs"]

[exports]
unit_paths = ["src"]
```

- `paths` is everything the package ships. A folder you add must be named here. Keep `tests` in it:
  the check that comes before publishing runs them.
- `minimum_adam_version` is the oldest Adam it works with; `adam init` writes the one you have.

**With a C library inside**, add its static libraries, one table for each target, and put `lib` in `paths`:

```text
[targets.x86_64-windows-gnu]
libraries = ["lib/x86_64-windows-gnu/libgreet.a"]

[targets.x86_64-linux-gnu]
libraries = ["lib/x86_64-linux-gnu/libgreet.a"]
```

**For programs in the browser**, the table is `[targets.wasm64-none-js]` and its `libraries` are the
JavaScript files. Write it with `libraries = []` when there are none: the table is what says that the package is
for the browser. Its test program has `@target "wasm64-none-js";`.

Say in `[package]` what it wraps: `library = "greet"` and `library_version = "2.1.0"`. Its C names go in
the unit `Greeting.C`, which `adam cimport` writes ([interop.md](interop.md)).

**Using another package**: `adam package add` it here too, by name or url. One added by its path cannot be
published (PK0019), so publish that one first.

**A test that needs what a machine may lack** (a graphics card, a window, sound) says so:
`test "draws a frame" when GPUReady()`, with a routine of yours that tries it. Where it is false the
test is reported `NOT RUN`. To insist on your own machine, add ` -- --all-must-run` to the test build.

## Write its zip

```text
adam package export -o dist
```

It writes `dist/Greeting-1.0.0.zip`, reads it back to check it, and prints two things you need: the
`hash`, and the entry for the package index. Any change to a file changes the hash, so export last.

Try that zip before anyone else does: unpack it into an empty folder, run its tests there, and
`adam package add` that folder in a new project.

## Publish a package

Publishing is public and cannot be taken back: a published version never changes. **Ask the user before
any step here that others can see**, and use their GitHub account, never one of your own.

1. **Put the zip on the web**, at an https address that stays. A release of the package's own GitHub
   repository is the usual place.
2. **Try it as a stranger would**, in a new project: `adam package add <url> --hash <hash>`, then build
   and run. From here anyone can use it that way; the index is only for finding it by name.
3. **Ask for a place in the index.** Fork [AdamLang-Packages](https://github.com/tinyBigGAMES/AdamLang-Packages),
   add the entry that export printed to `index.toml`, and open a pull request. Set `url` to where the
   zip is, and check that `owner` is the GitHub name that opens the pull request. Change nothing else, and
   do not put the package's files there.
4. **The check runs**, on Windows and on Linux: it fetches the zip, proves the hash, compares the entry
   with project.toml, checks every unit, and runs the tests. A package with a `[targets.wasm64-none-js]`
   table is checked and tested in a browser window instead, or as well when it has other tables. If it is red, fix the package, export and
   upload again, and put the new hash in the entry.
5. **A maintainer merges it.** The zip is copied to that repository, and `adam package search` and
   `adam package add Greeting` find it.

It waits if `minimum_adam_version` names an Adam that is not released yet.

## Publish a new version

Raise `version` in project.toml: the first number for a change that breaks programs using it, the second
for something new, the third for a fix. Export and upload as before. The pull request adds only the
new `[[package.version]]` part, under the package's entry; the old ones stay.

## Before you publish

- The tests and the example run, built for both targets where you can: `-t x86_64-windows-gnu` and
  `-t x86_64-linux-gnu`.
- The license is an open-source one, and the `LICENSE` file is there. If a C library is inside, its own
  license is shipped too.
- The description says in one line what it does.

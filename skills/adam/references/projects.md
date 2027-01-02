<!-- Written for Adam 0.9.0. Generated: an edit here is lost at the next release. -->

# Projects, packages and commands

## One file or a project

One file needs no project: `adam build hello.adam -r`. Units beside it are found by name. Make a
project when there are packages, assets or a library to build:

```text
adam init MyGame exe      a folder with project.toml, src/MyGame.adam, docs and assets
cd MyGame
adam build -r             build and run the project in this folder
```

A whole small project is in [the examples](../examples/README.md): `exe_basic`. Its project.toml:

```text
format = 1

[project]
name = "projects_exe_basic"
type = "exe"
main = "src/projects_exe_basic.adam"
```

`adam init` takes the kind of project last: `exe`, `dll`, `lib` or `package`. In project.toml, `type` is
`exe`, `dll` or `lib`; the main module's kind must agree. In git, keep project.toml, `project.lock` (which
packages, exactly), `src`, `docs` and `assets`; leave out `output` and `.adam`.

A project uses another project's library through a `[deps]` table (`adam deps add MathLib ../MathLib`) and a plain `import MathLib;`. After a change in the library, `adam check` the program at
once: the check reads the library's source as it is now, no build needed first.

## Where a build goes

`output/bin/<triple>/<mode>/`, under the project's folder, or the working folder when there is no project. The mode is
`debug`, `release_safe`, `release_fast` or `release_small`. `-o <dir>` changes the output folder.

## Targets and levels

- `-t x86_64-windows-gnu` or `-t x86_64-linux-gnu`. Either host builds both. On Windows `-r` runs a
  Linux program through WSL.
- `-t wasm64-none-js` builds a program for the browser, from either host: a folder with the `.wasm`, its
  script and `index.html`, for any web server. `-r` shows it in a window. Its text and exit code come to the terminal.
  All about it: [browser.md](browser.md).
- `-opt debug` (the default), `safe`, `fast` or `small`. `adam build -opt fast -r` is the usual release build.
- The program's own arguments follow ` -- `: `adam build tool.adam -r -- input.txt`.
- `-r` gives the program's exit code as adam's own.
- `-d` runs it under Adam's debugger.

Code for one target sits between `@ifdef TARGET_X86_64_WINDOWS_GNU` and `@endif`, with `@else` for
Linux; `TARGET_WASM64_NONE_JS` is the browser's. Prefer a library unit that already hides the difference.

## What a program says about itself

Directives in the main module:

- `@subsystem gui;` a Windows program with no console window.
- `@exeicon "app.ico";` its icon. `@addverinfo on;` with `@viproductname`, `@vimajor` and the others
  like them ([builtins.md](builtins.md)) fills in its version details (Windows). Together: `program_settings.adam` (below)

`program_settings.adam`: what a program says about its own build: how fast, which file goes beside it, the version Windows shows. Such lines stand first, before the imports.

```adam
module exe program_settings;

@optimize fast;
@addverinfo on;
@vimajor 1;
@viproductname "Harbour";
// Copied beside the program by every build
@copyfile "$R:src/program_settings.txt";

import System.IO;

var
  GText: string;

begin
  // $P: is the folder the program is in
  if ReadAllText("$P:program_settings.txt", GText) then
    print("{}", GText);
  end;
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
Mind the tide.
```

- `@optimize fast;`, `@target "x86_64-linux-gnu";` and `@outputpath "folder";` set what `-opt`, `-t` and
  `-o` set; the command line wins.

## Packages

A library that is not in the box is a package. It belongs to a project:

```text
adam package search           list every package
adam package add SDL3         download it, check it, write it into project.toml
adam build -r
```

`add` also compiles the package, for a debug build of the project's target: a large one takes some seconds and
prints `Compiling <unit> for <target>`. Every project that uses it then shares those compiled units, so do not
delete an `output` folder to "force" a package to rebuild: nothing of it is there. To start clean, run
`adam package clean --all`; `adam package restore` fetches and compiles everything again. A line `Not compiled now`
is no failure of the command: it names a unit the next build will report.

Then import its unit. A package that wraps a C library has `Name.C` (the C names) and `Name` (what
Adam adds, sometimes nothing): SDL3 is `import SDL3.C;`. Its own examples and tests come with it.
More programs are in `res/examples/packages`, a folder for each package (`res/examples/packages/SDL3`): each
is a project to copy, with its `project.toml`.

| Package | |
| --- | --- |
| `Box2D` | Box2D bindings: a 2D rigid body physics engine for games, linked statically |
| `cgltf` | cgltf bindings: glTF 2.0 loading and writing, linked statically |
| `Emerge` | A mind for any program that chooses again and again: tell it what it can do and how it went, and it learns what works |
| `ENet` | ENet bindings: reliable UDP networking for games, linked statically |
| `flecs` | flecs bindings: a fast entity component system, linked statically |
| `GLFW` | GLFW bindings: windows, OpenGL and Vulkan contexts, input and monitors, linked statically |
| `LDTK` | LDtk projects read over System.JSON: worlds, levels, IntGrid, tile, auto-layer and entity layers, fields, tilesets, enums |
| `llama` | llama.cpp: run GGUF models (text generation, chat, embeddings, decision models) on a Vulkan GPU or the CPU, linked statically |
| `Lua` | Lua bindings: a powerful, efficient, lightweight, embeddable scripting language, linked statically |
| `miniaudio` | miniaudio bindings: audio playback and capture, decoding, mixing and effects, linked statically |
| `MojoAL` | MojoAL bindings: OpenAL 1.1 3D audio over SDL3, linked statically |
| `Phaser` | Phaser 4 for Adam programs in the browser: 2D games with scenes, sprites, physics, input and sound |
| `SDL3` | SDL3 bindings: windows, input, audio, GPU and 2D rendering, linked statically |
| `SDL3_mixer` | SDL3_mixer bindings: sound and music loading, playback and mixing over SDL3 audio |
| `SDL_gp` | SDL_gp bindings: a fast 2D painter over SDL3's GPU API, linked statically |
| `SQLite` | SQLite bindings: a self-contained, serverless, zero-configuration SQL database engine, linked statically |
| `stb_c_lexer` | stb_c_lexer bindings: a lexer for C-like languages, linked statically |
| `stb_divide` | stb_divide bindings: integer division and modulus that round the same way on every compiler, linked statically |
| `stb_ds` | stb_ds bindings: typesafe dynamic arrays and hash maps, linked statically |
| `stb_dxt` | stb_dxt bindings: a DXT1 / DXT5 (BC1 / BC3) texture block compressor, linked statically |
| `stb_easy_font` | stb_easy_font bindings: a small bitmap font drawn as quads into a vertex buffer, linked statically |
| `stb_herringbone_wang_tile` | stb_herringbone_wang_tile bindings: herringbone Wang tile map generation, linked statically |
| `stb_hexwave` | stb_hexwave bindings: band-limited audio waveforms, linked statically |
| `stb_image` | stb_image bindings: an image loader (JPEG, PNG, TGA, BMP, PSD, GIF, HDR, PIC, PNM), linked statically |
| `stb_image_write` | stb_image_write bindings: an image writer (PNG, BMP, TGA, JPEG, HDR), linked statically |
| `stb_include` | stb_include bindings: #include directive processing for text files, linked statically |
| `stb_leakcheck` | stb_leakcheck bindings: allocation tracking that reports the blocks never freed, linked statically |
| `stb_perlin` | stb_perlin bindings: Perlin noise (plain, ridged, fractal, turbulence), linked statically |
| `stb_rect_pack` | stb_rect_pack bindings: rectangle packing for texture atlases, linked statically |
| `stb_truetype` | stb_truetype bindings: TrueType / OpenType font parsing and glyph rasterizing, linked statically |
| `stb_vorbis` | stb_vorbis bindings: an Ogg Vorbis audio decoder, linked statically |
| `TMX` | Tiled TMX maps read over System.XML: tilesets, tile, object, image and group layers, templates |
| `Tweening` | Back, Elastic and Bounce easing curves and a Tween, built on System.Math |
| `zstd` | zstd bindings: Zstandard fast lossless compression, multithreaded, linked statically |

`Emerge` is for a choice a program makes again and again and should learn from.

`adam package list` shows what the project uses, `adam package update` moves it to a newer release and
`adam package remove SDL3` takes one out. A package from anywhere: `adam package add <url> --hash <hash>`.

To make one of your own and publish it: [packages.md](packages.md).

## Assets

Put pictures, sounds and levels in the project's `assets` folder: the program ships them as one file, `MyGame.rez`.
`adam init` writes this into project.toml, and with it every build packs the folder by itself when an asset was
added, changed or deleted, and puts `MyGame.rez` beside the program:

```text
[pack]
password = "..."
auto = true
```

A project without `auto = true` is packed only by `adam pack`: after changing an asset there, run it, or the program
still reads the old one. Prefer adding the key. A build that says DR0036 could not pack and stopped: close the program
that holds the file. Never put the output folder inside `assets`. All of it is the same for a browser program. Open one entry with `System.CustomIO`:
`CreateZipFileIO("$P:MyGame.rez", "hello.txt", ProjectPassword())`. The pack password encrypts it by AES-128 (a zip
program opens it with the password); the program holds that password, so put no secret in there. A large file in it is
read in place: seek in it freely. A file can also be built into
the program with `@addresdata "file";` and read through `System.ResData`.

## Commands

`adam help <command>` lists a command's options.

| Command | |
| --- | --- |
| `adam build [<file\|folder>]` | Build the program whose main module is \<file>, or the project whose project.toml is in \<folder> (default: the current folder), into an exe |
| `adam check <file>` | Check \<file>, a program's main module or a unit alone: the front end only, nothing built |
| `adam init <name> <exe\|dll\|lib\|package>` | Make a new project in the folder \<name> under the current folder: project.toml, src/\<name>.adam, docs/\<name>.md and assets/ |
| `adam pack [<folder>]` | Zip the assets folder of the project whose project.toml is in \<folder> (default: the current folder) into \<name>.rez in its output folder (-o's when given, where a build with the same -o looks), with its pack password |
| `adam info [<folder>]` | Print the project whose project.toml is in \<folder> (default: the current folder) as one line of JSON, for an editor |
| `adam deps <add\|remove\|list> [<name> [<folder>]] [<project folder>]` | Add, remove or list the dll and lib projects in the [deps] table of the project whose project.toml is in \<project folder> (default: the current folder) |
| `adam package <add\|remove\|update\|restore\|list\|tree\|verify\|search\|clean\|export> [<folder\|url\|name\|alias\|text>]` | Work on the packages of the project in the current folder (--project names another) |
| `adam cimport <spec>` | Turn the C headers an import spec (\<name>.cimport.toml) names into an Adam .C binding unit |
| `adam webimport <spec>` | Turn the Web IDL files an import spec (\<name>.webimport.toml) names into an Adam unit over what a browser has |
| `adam cheader <file>` | Write the C header and the Pascal unit of the unit \<file> a host shares with its mem modules (libadam) |
| `adam bench [<kernel> ...]` | Time res/bench's kernels (default: all) beside their C twins at each level -opt names (a comma list, default: all four) for each triple -t names (a comma list, default: the host's) |
| `adam stats [<folder\|file>]` | Count the Adam source in \<folder> and below (default: the current folder) or in one \<file>: files, lines of code, docs, comments and blank, routines, types, tests |
| `adam dap` | Serve the Debug Adapter Protocol on stdin / stdout, for an editor's debugger |
| `adam lsp` | Serve the Language Server Protocol on stdin / stdout, for an editor's diagnostics |
| `adam editor [<file> ...]` | Start the Adam editor on its own, with each \<file> open |
| `adam help [<command>]` | Show this help, or one command's |

`adam editor` is Adam's own editor: Build and Run there take the project the open file is in, the nearest
`project.toml` above it, so an example inside a package runs as itself, unless the person set an active
project. `adam lsp` gives any other editor errors, hover, completion, find
references, rename, signature help and quick fixes, and `adam dap` its debugger. When you can call a
language server, let it rename: `textDocument/rename` changes every file of the project by what the
name means and is refused, with the reason, when the result would not compile or would mean something
else; a search and replace of the text catches other names, comments and strings. `textDocument/references`
finds every use before you change a routine. `textDocument/codeAction` on an error gives the edit for a
misspelt name or a missing import, already proven to compile. `adam bench` times Adam's own kernels; a program times itself with `System.Bench`.
`adam stats` counts source lines, and `adam info` prints a project as JSON for a tool.

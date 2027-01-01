<!-- Written for Adam 0.8.0. Generated: an edit here is lost at the next release. -->

# The compiler's source

A line for every unit, taken from the first line of its header; the header says much more, so read it
before you change the unit. [AGENTS.md](../AGENTS.md) has the setup, the build loop and the order the
steps run in.

## A feature from its name to its test

`align(T)` gives a type's alignment in bytes. It is a small feature that crosses most of the front
end, and it came in one commit: `git show 3374e90e`.

| What it needed | Where | Look at |
| --- | --- | --- |
| A value in the list of built-ins | `Adam.Compiler.Lexer` | `Intrinsic` |
| Its row: spelling, what it takes, the text the editor and the docs show | `Adam.Compiler.Lexer` | `IntrinsicRow` |
| The word read as a name, because `align` is also a record's keyword | `Adam.Compiler.Parser` | `DoPrimary`, `DoAlignName` |
| Its rule: one argument, and it is a type | `Adam.Compiler.Semantics` | `DoIntrinsic`, `DoSizeOf` |
| The error's words, for a value given in place of a type | `Adam.Core.Messages` | `ADAM_MSG_SEMANTICS_SIZE_OF_VALUE` |
| Its value, known while compiling | `Adam.Compiler.Folding` | `TypeAlign` |
| The new value in a list that `.acu` files hold | `Adam.ACU.Format` | `ADAM_ACU_FORMAT_VERSION` |

Its tests, in `bin/res/tests`: `call/call_align.adam` runs it on each sort of type,
`call/call_err_align_value.adam` is refused, `generic/generic_align_param.adam` uses it on a type
parameter, and `lex/lex_intrinsics.adam`, which lists every built-in, got its line and its new count.

The value is known while compiling, so nothing after the front end changed. A feature that runs code
goes further. `when` on a test block (`git show 90449066`) also has:

| What it needed | Where | Look at |
| --- | --- | --- |
| The runtime routine's name, for the compiler to call | `Adam.Compiler.AST` | `RuntimeRoutine`, `TestNotRun` |
| The branch and the call, as SSA code | `Adam.Backend.Lowering` | `DoTestWhen` |
| The routine itself | `System.Runtime` | `TestNotRun` |

## Shared by every part

| Unit | What it is |
| --- | --- |
| `Adam.Core.Common` | The foundation's shared vocabulary |
| `Adam.Core.Containers` | The compiler's containers, over System.Collections' generic ones |
| `Adam.Core.DebugSources` | Where the sources a debug build names are |
| `Adam.Core.Messages` | Every text a diagnostic shows the user |
| `Adam.Core.NearName` | The name a misspelt one most likely means (a report's "did you mean") |

## The front end: text to a checked tree

| Unit | What it is |
| --- | --- |
| `Adam.Compiler.AST` | The whole-program AST |
| `Adam.Compiler.Binding` | The binding unit of a dll or a lib |
| `Adam.Compiler.CHeader` | The C header of a dll or a lib, or of a unit a C host shares with its mem modules |
| `Adam.Compiler.CInterface` | The C interface of a dll, a lib or a unit a C host shares with its mem modules: the one model every binding writer renders |
| `Adam.Compiler.Conditionals` | The conditional-directive filter |
| `Adam.Compiler.Crossing` | How the values of an `external` routine of a wasm program cross to the library it names |
| `Adam.Compiler.Diagnostics` | Errors in Adam's words |
| `Adam.Compiler.Folding` | The value of every constant expression, written into its ResolvedConst (used by Semantics as it types the tree) |
| `Adam.Compiler.Formats` | A print / println format read once (used by Semantics: the plan it gives is the AST's, Lowering only reads it) |
| `Adam.Compiler.Layout` | Where every value lives in memory, as the compile's target lays it out, written into the AST |
| `Adam.Compiler.Lexer` | Source bytes -> tokens |
| `Adam.Compiler.Literals` | A string or character literal's value |
| `Adam.Compiler.Meta` | The routines the compiler runs while it compiles |
| `Adam.Compiler.Parser` | Tokens to the AST, one parser per file |
| `Adam.Compiler.PascalBinding` | The Pascal binding of a dll, a lib or a unit a host shares with its mem modules |
| `Adam.Compiler.Scopes` | The scope rule, once |
| `Adam.Compiler.Semantics` | Adam's rules, results into the AST |
| `Adam.Compiler.SourceFiles` | Every source file of one build |
| `Adam.Compiler.SourceText` | Source bytes and places in them |
| `Adam.Compiler.Symbols` | The linkage each routine gets and the symbol the linker sees, written into the AST |
| `Adam.Compiler.Types` | The type rule, once (used by Semantics, later the backend and the language server) |
| `Adam.Compiler.UnicodeNames` | The \N{name} table |

## Targets: what the front end asks

| Unit | What it is |
| --- | --- |
| `Adam.Target` | The target interface |
| `Adam.Target.Linux64` | x86_64-linux-gnu, the second target |
| `Adam.Target.Registry` | The targets Adam has |
| `Adam.Target.Wasm64` | What every wasm64 target shares |
| `Adam.Target.Wasm64NoneJS` | wasm64-none-js, a program for any JavaScript |
| `Adam.Target.Win64` | x86_64-windows-gnu, the first target |

## The backend: the tree to objects

| Unit | What it is |
| --- | --- |
| `Adam.Backend.Archive` | The ar archive (a static library's container) |
| `Adam.Backend.DebugInfo` | A debug build's debug information, target-neutral |
| `Adam.Backend.DebugMaker` | A build's debug information (a debug build's, or -g's at a release level) built from the tree and the generated code |
| `Adam.Backend.Generate` | The lowered program through the target parts |
| `Adam.Backend.Icon` | An .ico file read by the compiler itself, on every target (@exeicon): its directory checked, its largest image decoded to RGBA |
| `Adam.Backend.Lookups` | What a link's library search asked of the disk (below the format parts: COFF's and ELF's searches both record into it) |
| `Adam.Backend.Lowering` | The analyzed AST -> the SSA IR |
| `Adam.Backend.Parts` | The three target parts |
| `Adam.Backend.SSA` | The SSA IR |
| `Adam.Backend.Sections` | Where the three target parts meet |
| `Adam.Backend.Targets` | The backends Adam has |
| `Adam.Backend.Unwind` | x86_64 table unwind data |

## The optimizer

| Unit | What it is |
| --- | --- |
| `Adam.Opt.Analysis` | The facts the optimizer's passes read |
| `Adam.Opt.CFG` | Control flow simplification, jump threading and tail merging |
| `Adam.Opt.Combine` | Copy propagation and algebra |
| `Adam.Opt.Contracts` | Contracts proven and disproven |
| `Adam.Opt.DCE` | Aggressive dead code elimination |
| `Adam.Opt.Facts` | Routine facts inferred from the IR |
| `Adam.Opt.Gvn` | Global value numbering |
| `Adam.Opt.IPO` | Interprocedural optimization |
| `Adam.Opt.Inline` | Inlining |
| `Adam.Opt.Loops` | The loop passes: loop form, licm, indvars and loopshape |
| `Adam.Opt.Memory` | Memory: small copies and fills as scalar moves, store-load forwarding, dead store elimination |
| `Adam.Opt.Pipeline` | The optimizer's pass list per level |
| `Adam.Opt.Promote` | Stack slots promoted to SSA values |
| `Adam.Opt.Ranges` | The ranges a function's values keep to |
| `Adam.Opt.Sccp` | Sparse conditional constant propagation |
| `Adam.Opt.Tail` | Tail calls: tailrec and tailcall |

## x86_64

| Unit | What it is |
| --- | --- |
| `Adam.X64.Allocate` | x86_64 register allocation |
| `Adam.X64.Arch` | The x86_64 arch part |
| `Adam.X64.Encode` | x86_64 machine code bytes |
| `Adam.X64.Layout` | Machine cleanup and block layout |
| `Adam.X64.Machine` | The x86_64 machine IR |
| `Adam.X64.Probe` | The x86_64 stack probe |
| `Adam.X64.Registers` | x86_64's registers |
| `Adam.X64.Schedule` | List scheduling in blocks |
| `Adam.X64.Select` | x86_64 instruction selection |

## Each system's calls and unwinding

| Unit | What it is |
| --- | --- |
| `Adam.Win64.ABI` | The Windows x64 convention |
| `Adam.Win64.Unwind` | Windows x64 unwind data |
| `Adam.SysV.ABI` | The System V x86_64 convention |
| `Adam.SysV.Unwind` | x86_64-linux-gnu's unwind data |

## Windows files: objects, programs, debug information

| Unit | What it is |
| --- | --- |
| `Adam.COFF.Archive` | An ar archive's COFF members read and written: a static lib (.a / .lib) or an import lib (.dll.a / import .lib) |
| `Adam.COFF.Exports` | A library found, a DLL's export names read |
| `Adam.COFF.Foreign` | A static library's COFF objects taken into the link |
| `Adam.COFF.Format` | The COFF / PE format part |
| `Adam.COFF.Linker` | A SectionSet and its imports as a PE32+ exe |
| `Adam.COFF.Reader` | A COFF object read: its sections, relocations and symbols (the foreign objects a static library's members are) |
| `Adam.COFF.Resources` | The resources a PE32+ image carries: the version resource, an icon, the .rsrc section that holds them |
| `Adam.COFF.Writer` | A SectionSet as COFF object bytes |
| `Adam.PDB.CodeView` | A debug build's debug information as CodeView, the form a COFF object's .debug$S / .debug$T sections hold and a PDB's streams are made of |
| `Adam.PDB.MSF` | The Multi-Stream File (MSF 7.00) a PDB is: numbered streams of bytes laid in fixed-size blocks |
| `Adam.PDB.Merge` | One object's CodeView merged into a link's PDBInput |
| `Adam.PDB.Refs` | Where a CodeView record holds its type and id indices |
| `Adam.PDB.Writer` | A PDB 7.00 written from a link's merged debug information, and the PDB read back as text (the rows' view) |

## Linux files: objects, programs, debug information

| Unit | What it is |
| --- | --- |
| `Adam.ELF.DWARF` | A debug build's DWARF 5 |
| `Adam.ELF.Dynamic` | What a dynamically linked ELF64 exe holds beside its code |
| `Adam.ELF.Foreign` | ELF objects taken into a link: a unit's own object whole, a static library's members pulled in by undefined symbol, merged into the SectionSet |
| `Adam.ELF.Format` | The ELF format part |
| `Adam.ELF.Linker` | A SectionSet and its static libraries as an ELF64 executable |
| `Adam.ELF.Reader` | An ELF64 object read: its sections, relocations and symbols (a unit's compiled object, and the foreign objects a static library's members are) |
| `Adam.ELF.Writer` | A SectionSet as an ELF64 relocatable object |

## The WebAssembly target: its code and its .wasm files

| Unit | What it is |
| --- | --- |
| `Adam.Wasm64.ABI` | The wasm64 calling convention |
| `Adam.Wasm64.Arch` | The wasm64 arch part |
| `Adam.Wasm64.Select` | One IR function as a WebAssembly function's body |
| `Adam.Wasm64.Structure` | A function's jumps as WebAssembly's nested blocks |
| `Adam.Wasm64.Types` | The IR's types as WebAssembly's, below the wasm64 arch and ABI parts |
| `Adam.Wasm.DebugInfo` | What a browser's own debugger is told of a WebAssembly program |
| `Adam.Wasm.Encoding` | WebAssembly's own values and number forms, below every Adam.Wasm.* unit |
| `Adam.Wasm.Format` | The WebAssembly format part |
| `Adam.Wasm.Glue` | What stands beside a WebAssembly program's .wasm |
| `Adam.Wasm.Libraries` | The files a wasm program's `external` clauses name |
| `Adam.Wasm.Linker` | WebAssembly objects merged into a SectionSet, and a SectionSet linked into one finished module |
| `Adam.Wasm.Reader` | A WebAssembly module read: a linkable object (an Adam unit's, a lib's, one clang wrote) or a finished module |
| `Adam.Wasm.Script` | JavaScript read as far as a wasm program needs it |
| `Adam.Wasm.Writer` | A SectionSet as a linkable WebAssembly object |

## Compiled units

| Unit | What it is |
| --- | --- |
| `Adam.ACU.Format` | An Adam compiled unit's (.acu) layout |
| `Adam.ACU.Reader` | A compiled unit's (.acu) payload back into the tree |
| `Adam.ACU.Writer` | A checked unit's .acu payload |

## The command line and the build

| Unit | What it is |
| --- | --- |
| `Adam.Driver.Assets` | A project's assets folder packed into its .rez, by adam pack and by a build whose project.toml says [pack] auto = true: one routine for both |
| `Adam.Driver.Bench` | adam bench: res/bench's kernels built at each level for each triple |
| `Adam.Driver.BuildRecord` | What a build read and wrote, kept so the next build of the same program can tell nothing changed (a build that changes nothing does nothing) |
| `Adam.Driver.CLI` | adam's command line |
| `Adam.Driver.Compiler` | The orchestrator |
| `Adam.Driver.Contracts` | A unit's contracts proven as it is compiled |
| `Adam.Driver.Copies` | A file copied beside the program a build writes |
| `Adam.Driver.Packages` | A project build's packages made ready for the compile |
| `Adam.Driver.Project` | A project's project.toml |

## Packages

| Unit | What it is |
| --- | --- |
| `Adam.Package.Archive` | A package zip unpacked safely into staging |
| `Adam.Package.Cache` | The shared package cache: fetched packages kept once per user, by their adam-tree-v1 hash |
| `Adam.Package.Commands` | adam package's verbs, on a project's packages and the shared package cache |
| `Adam.Package.Export` | A package folder written as its release zip (adam package export) |
| `Adam.Package.Fetch` | Packages fetched by url: the zip downloaded over HTTPS into the shared package cache |
| `Adam.Package.Index` | The package index: what adam package search lists and adam package add \<name>[@\<version>] looks a name up in |
| `Adam.Package.Lock` | project.lock: a snapshot of a project's resolved dependency graph, written the same way on every machine |
| `Adam.Package.Manifest` | The package tables of a project.toml |
| `Adam.Package.ManifestEdit` | Dependency edits of project.toml's text |
| `Adam.Package.Paths` | Portable package member paths (package schema 1) |
| `Adam.Package.Resolve` | A project's dependency graph: every package it needs, reached once, checked, in a fixed order |
| `Adam.Package.Restore` | A project's packages restored: its graph resolved, its lock file checked, and written as the lock mode allows |
| `Adam.Package.Scaffold` | A new package folder (adam init \<name> package) |
| `Adam.Package.Settings` | How a project's packages are fetched and kept: the root project's [packages] table, then the command line's flags |
| `Adam.Package.Transaction` | A project's files changed together or not at all, one adam at a time |
| `Adam.Package.TreeHash` | A package's identity: the adam-tree-v1 hash |
| `Adam.Package.Version` | Semantic Versioning 2.0.0 for packages |

## Importing C headers

| Unit | What it is |
| --- | --- |
| `Adam.CImport.Bodies` | `adam cimport`'s routine bodies: a header's static / inline C function as the Adam routine it means |
| `Adam.CImport.CTypes` | `adam cimport`'s C type model: the types Adam.CImport.Parser reads, and their layout as the target lays them out |
| `Adam.CImport.Clang` | clang's answers to the __has_* queries |
| `Adam.CImport.Docs` | The header's own comments on a declaration made into the parts of an Adam `///` doc |
| `Adam.CImport.Headers` | Where `adam cimport` finds its C headers: the one way the importer reaches a header |
| `Adam.CImport.LayoutProbe` | `adam cimport`'s layout proof: the C file that checks a `.C` unit's records against the headers |
| `Adam.CImport.Lexer` | C preprocessing tokens for `adam cimport`: one header's text as the pp-tokens of C's translation phases 1..3, as clang makes them |
| `Adam.CImport.Macros` | `adam cimport`'s macros: a #define as the Adam constant or routine it means |
| `Adam.CImport.Merge` | One `.C` unit for several targets: the units `adam cimport` writes for each target of a spec's `targets` merged into one text |
| `Adam.CImport.Parser` | `adam cimport`'s C declaration parser: the preprocessed tokens of an import as C declarations |
| `Adam.CImport.Preprocessor` | `adam cimport`'s C preprocessor: C's translation phase 4, as clang -E does it, over the headers Adam.CImport.Headers finds |
| `Adam.CImport.Spec` | An import spec: the TOML file `adam cimport` runs (\<name>.cimport.toml) |
| `Adam.CImport.UsedUnit` | The public routines a [uses] unit declares, read from its source |
| `Adam.CImport.Writer` | `adam cimport`'s binding writer: the parsed declarations as an Adam `.C` unit |

## Importing Web IDL: what a browser has

| Unit | What it is |
| --- | --- |
| `Adam.WebImport.Lexer` | Web IDL's tokens for `adam webimport` (the Web IDL standard, section 2: https://webidl.spec.whatwg.org/) |
| `Adam.WebImport.Model` | What the Web IDL files say, as `adam webimport` reads them (the Web IDL standard, section 2) |
| `Adam.WebImport.Parser` | Web IDL for `adam webimport` (the Web IDL standard, section 2: https://webidl.spec.whatwg.org/) |
| `Adam.WebImport.Spec` | A Web IDL import spec: the TOML file `adam webimport` runs (\<name>.webimport.toml) |
| `Adam.WebImport.Writer` | The unit `adam webimport` writes: what the browser has, as Adam declarations (`external web`) |

## Adam inside another program

| Unit | What it is |
| --- | --- |
| `Adam.Embed` | Adam compiled at run time inside a host program, libtcc-like: a program importing this unit is an embedding host |
| `Adam.Embed.Build` | The compiler's side of Adam compiled at run time inside a host program |
| `Adam.Embed.CAPI` | libAdam's C API: the C names a C or Delphi host calls |
| `Adam.Embed.Check` | A mem module checked against its host's exe file |
| `Adam.Embed.HostFile` | What an embedding host's exe file carries for its mem modules |
| `Adam.Embed.Linux64` | The OS steps of Adam.Embed's memory modules, x86_64-linux-gnu |
| `Adam.Embed.Units` | Where a mem module's units come from |
| `Adam.Embed.Win64` | The OS steps of Adam.Embed's memory modules, x86_64-windows-gnu |

## The debugger

| Unit | What it is |
| --- | --- |
| `Adam.Debug.Console` | The console Adam's debugger runs in |
| `Adam.Debug.Console.Linux64` | The console Adam's debugger runs in, on x86_64-linux-gnu |
| `Adam.Debug.Console.Win64` | The console Adam's debugger runs in, on x86_64-windows-gnu |
| `Adam.Debug.DAP` | Adam's debug adapter (adam dap) |
| `Adam.Debug.REPL` | Adam's console debugger (adam build -d) |
| `Adam.Debug.Runtime` | Adam's debugger engine |
| `Adam.Debug.Symbols` | What a program's debug information says about it |
| `Adam.Debug.Symbols.Linux64` | x86_64-linux-gnu's debug symbols: Adam's DWARF read through Adam.ELF.DWARF |
| `Adam.Debug.Symbols.Win64` | DebugSymbols for x86_64-windows-gnu: Adam's PDB read through DbgHelp |
| `Adam.Debug.Target` | The process under Adam's debugger |
| `Adam.Debug.Target.Linux64` | The process under Adam's debugger on x86_64-linux-gnu |
| `Adam.Debug.Target.Win64` | Adam.Debug.Target's part for x86_64-windows-gnu |
| `Adam.Debug.Targets` | The debug targets Adam has |

## The language server

| Unit | What it is |
| --- | --- |
| `Adam.LSP.Calls` | The call hierarchy's facts |
| `Adam.LSP.Complete` | The completion items at a place |
| `Adam.LSP.Docs` | A `///` doc comment as Markdown |
| `Adam.LSP.Document` | One text the language server holds |
| `Adam.LSP.Find` | What a place in a document names |
| `Adam.LSP.Fixes` | What would mend an error |
| `Adam.LSP.Format` | Document formatting for the language server |
| `Adam.LSP.Hints` | Inlay hints |
| `Adam.LSP.Hover` | A declaration as a hover shows it |
| `Adam.LSP.Outline` | A module's symbols as an outline shows them |
| `Adam.LSP.References` | Every place a name is used, and its renaming |
| `Adam.LSP.Server` | Adam's language server (adam lsp) |
| `Adam.LSP.Signature` | The parameters of the call being typed |
| `Adam.LSP.Tokens` | The language server's semantic tokens |
| `Adam.LSP.URI` | File:// URIs and paths |
| `Adam.Protocol.Stdio` | The process's standard input and output as a ProtocolChannel: adam dap's (later adam lsp's) channel to the editor that started it |
| `Adam.Protocol.Stdio.Linux64` | Adam.Protocol.Stdio's x86_64-linux-gnu part over std System.Linux |
| `Adam.Protocol.Stdio.Win64` | Adam.Protocol.Stdio's x86_64-windows-gnu part over std System.Windows |
| `Adam.Protocol.Transport` | The base protocol LSP and DAP share |

## Reports: adam bench and adam stats

| Unit | What it is |
| --- | --- |
| `Adam.Bench.Report` | adam bench's numbers, its results JSON and its HTML5 report |
| `Adam.Stats.Report` | A StatsReport as text and as JSON (adam stats) |
| `Adam.Stats.Scan` | How much Adam source a folder holds (adam stats) |

## The maintainers' own jobs

| Unit | What it is |
| --- | --- |
| `Adam.Dev.Asar` | An Electron app archive (app.asar) written from a folder, target-neutral |
| `Adam.Dev.BuildAdam` | Adam builds itself on whichever host it runs |
| `Adam.Dev.Docs` | A unit's public declarations and their `///` docs as one line of JSON |
| `Adam.Dev.Editor` | The editor built for the release beside adam.exe |
| `Adam.Dev.Pack` | The zips a TOML pack spec describes, written by std System.Pack |
| `Adam.Dev.Stamp` | An existing program's resources replaced, target-neutral over its host part (@ifdef, as Adam.Debug.Console) |
| `Adam.Dev.Stamp.Step` | The step a resource stamp failed at: below Adam.Dev.Stamp and its host parts, which both name it |
| `Adam.Dev.Stamp.Win64` | Adam.Dev.Stamp's x86_64-windows-gnu part over std System.Windows |

## The runtime, in `bin/res/runtime`

| Unit | What it is |
| --- | --- |
| `System.Runtime` | The runtime every Adam program carries |
| `System.Runtime.FaultChain` | The one owner of the process's fault action that every Adam runtime in a process shares (an exe's and each Adam shared object's / dll's, or only shared objects' in a C host) |
| `System.Runtime.FrameCache` | The leak tracker's frame cache |
| `System.Runtime.LibC` | The pure C routines the runtime calls (a block of bytes copied or filled, two C strings compared, a C string's length) |
| `System.Runtime.Linux64` | The platform routines of x86_64-linux-gnu |
| `System.Runtime.Numbers.Wasm64` | A float's decimal digits and back, for every wasm64 target |
| `System.Runtime.Unicode` | The Unicode facts print's text specs read |
| `System.Runtime.Unwind` | The unwind tables' one decoder |
| `System.Runtime.Wasm64` | The platform routines every wasm64 target shares |
| `System.Runtime.Wasm64NoneJS` | The platform routines of wasm64-none-js |
| `System.Runtime.Win64` | The platform routines of x86_64-windows-gnu |

## The test runner, in `projects/adamtest/src`

| Unit | What it is |
| --- | --- |
| `Adam.Testbed.Runner` | adamtest's command line: collects the tests, runs each through adam.exe, compares, reports |
| `Adam.Testbed.Spec` | A test file's spec: its @@test block and its report markers |

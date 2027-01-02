<!-- Written for Adam 0.9.0. Generated: an edit here is lost at the next release. -->

# Error codes

One line for each code: what it means and what to do. Search this file for the code; do not read it whole.

## The ones met first

| Code | Usually |
| --- | --- |
| PR0001 | the word before the place is not Adam's, or a `;`, `then`, `do` or `end` is missing |
| SM0021 | the name is misspelt (case matters), its unit is not imported, or it is another language's word |
| SM0002 | the name is declared further down: move it up or use `forward` |
| SM0200 | the two types differ: write the cast the message shows |
| SM0250 | the operator does not take these types: `&` for bits, `FormatStr` to join a number to text |
| SM0612 | a path through the routine ends without `return` |
| SM0613 | a call without `()`, or a value nobody uses |
| SM0018 | write `self.` before a member |
| SM0252 | the type declares no such operator: two records, or `<` on two `ref` of an object without one |
| SM0502 | the `{}` and the values do not match |
| SM0427 | an `own` cannot be copied: hand it over with `move(LDog)`, or use `ref` |
| LK0001, EL0002 | nothing linked holds a routine declared `external` (the Windows code, the Linux code) |

## AR

- `AR0001` A file linked as a static library is no archive: it does not start with `!<arch>`. Check the library named, and that it is a static library (.a / .lib).
- `AR0002` A static library is damaged: a member header is cut off or not valid (the message gives the offset). Build or copy the library again.
- `AR0003` A static library is damaged: a member names a long name its long-name table does not hold. Build or copy the library again.
- `AR0004` A static library is damaged: its symbol index is cut off or points past the file. Build or copy the library again.
- `AR0005` An import library is damaged: a short import member does not hold the two names its size says. Build or copy the import library again.

## AU

- `AU0001` A compiled unit (.acu) is damaged (the message says how). Delete it from the output's acu folder: the next build compiles the unit again from its source.
- `AU0002` A compiled unit (.acu) uses a declaration its import no longer declares: it was compiled against an older import. Delete it from the output's acu folder: the next build compiles it again.
- `AU0003` A compiled unit (.acu) uses a unit the build has not loaded. Delete it from the output's acu folder so the next build compiles it again, and check that the unit it names can be found.

## BN

- `BN0001` A kernel name the benchmark does not have
- `BN0002` The benchmark program did not build for a triple at a level
- `BN0003` A benchmark program (Adam's or C's) could not run, or ended with an exit code
- `BN0004` A triple's prebuilt C benchmark is missing
- `BN0005` A kernel's checksum differs from its C twin's
- `BN0006` A run printed no result line for its kernel
- `BN0007` --check: no --baseline file is results for the triple
- `BN0008` --check: a kernel's ratio to C grew past the margin over the baseline's
- `BN0009` The JSON results could not be written
- `BN0010` A triple whose programs this host cannot run
- `BN0011` The HTML report could not be written
- `BN0012` The report template could not be read, parsed or rendered
- `BN0013` A --render or --baseline file is no adam bench results (of this format)
- `BN0014` --check: two --baseline files are results for the same triple
- `BN0015` Every kernel asked for needs what the triple's programs do not have (threads)

## CC

- `CC0001` The headers have another token where the C grammar wants the one the message names. Check the header there, or the defines that shape it.
- `CC0002` A declaration whose type is no type the headers declare. Import the header that declares it, or set the define that does.
- `CC0003` Type specifiers that do not combine into one C type (as `short long`). Check the header there, or the defines that shape it.
- `CC0004` An integer constant expression was wanted (an array size, a bit width, an enum value) and this is none, or takes the size of a type with no size. Check the header there.
- `CC0005` Division by zero in a constant expression of the headers. Check the header there, or the defines that shape it.
- `CC0006` An array size below zero in the headers. Check the header there, or the defines that shape it.
- `CC0007` A struct, union or enum tag used as another kind than it was declared before. Check the header there.
- `CC0008` A struct, union or enum defined twice. Check that a header is not read twice without an include guard, or the defines that shape it.
- `CC0009` A C form the importer does not read. Leave that declaration out of the import (the spec's `[skip]`), or give its binding by hand in an `[[insert]]`.
- `CC0010` The headers end inside a declaration. Check the last header for a missing `;` or closing brace, or the defines that cut it short.
- `CC0011` A declaration at file scope with no name. Check the header there.

## CD

- `CD0001` A conditional directive has no symbol after it. Write the symbol it tests, an identifier such as `DEBUG` (`@ifdef DEBUG`).
- `CD0002` An `@elseif`, `@else` or `@endif` with no open `@ifdef` / `@ifndef` before it. Remove the stray directive, or add the `@ifdef` / `@ifndef` it belongs to.
- `CD0003` An `@elseif` or a second `@else` after a branch's `@else`. `@else` is the last branch: move it below every `@elseif`, or close the block with `@endif` first.
- `CD0004` An `@ifdef` / `@ifndef` is still open at the end of the file (the message points at it). Add its `@endif`.
- `CD0005` `@target` stands outside the directive prologue, the directives right after the module header. Move it up, directly below the module header.
- `CD0006` `@target` inside an `@ifdef` / `@ifndef` branch. A module's target cannot depend on a branch: put `@target` outside every conditional block.
- `CD0007` `@target` after a conditional directive. The target comes first: put `@target` above the first `@ifdef` / `@ifndef`.
- `CD0008` `@target` is given twice. A module names one target: keep one `@target`.
- `CD0009` `@target` takes a plain string literal naming a target triple (`@target "x86_64-linux-gnu";`).
- `CD0010` The `@target` text is not shaped like a target triple (arch-os-abi or arch-vendor-os-abi, such as `x86_64-windows-gnu`). Check its spelling.
- `CD0011` The triple is well formed, but Adam does not build for it. Use one of the supported targets the message lists.
- `CD0012` An imported unit's `@target` names another triple than the main module's. A build has one target: make the unit's `@target` match, or drop it from the unit.
- `CD0013` `@optimize` inside an `@ifdef` / `@ifndef` branch. Put it outside every conditional block.
- `CD0014` `@optimize` after a conditional directive. Put it above the first `@ifdef` / `@ifndef`.
- `CD0015` `@optimize` is given twice. Keep one.
- `CD0016` The `@optimize` value is not an optimization level. Use one of the levels the message lists.
- `CD0017` The `@optimize` value is the old spelling of a level. Write the name the message shows.

## CI

- `CI0001` Warning: a C declaration the unit does not bind (the message gives the reason). Bind it by hand in an `[[insert]]` if the program needs it.
- `CI0002` An `[[insert]]` anchor that is not in the written unit, or not as many times as its occurrence asks. Fix the anchor text or the occurrence.
- `CI0003` Two C declarations would get one Adam name. Rename one of them in the spec.
- `CI0004` A file cimport writes (the unit, or its layout probe) cannot be written. Check that the output folder can be written.
- `CI0005` A `[macro_params]` entry that names nothing: no function-like macro of the headers, no parameter of that macro, or no C type name. Fix the entry.

## CL

- `CL0002` The first word on the command line is no adam command. Check its spelling; `adam help` lists the commands.
- `CL0003` A command that builds or checks was given no file. Name the main module's file (or a project folder) after the command.
- `CL0004` One positional argument too many: the command takes one (or two) and the message names the extra one. Drop it, or quote a path that holds spaces.
- `CL0005` An option the command given does not have. Check its spelling; `adam help <command>` lists that command's options.
- `CL0006` `adam help` was asked about a word that is no command, so there is no help for it. `adam help` alone lists the commands.
- `CL0007` An option that takes a value was given none (it ended the line, or another option came next). Put its value right after it.
- `CL0008` The same option is given twice. Give it once.
- `CL0009` `-t` names no target Adam has. Use one of the triples the message lists (for example x86_64-windows-gnu or x86_64-linux-gnu).
- `CL0010` Arguments after `--` with neither -r nor -d: they are the program's arguments, so they need a run. Add -r (or -d), or drop them.
- `CL0011` The program was built, but -r could not start it. Check that the exe is there and that nothing on the machine blocks it, then run it again.
- `CL0012` Warning: the program was built for a target this machine does not run, so -r did not run it. Run it on a machine of that target.
- `CL0013` `build` was given a folder with no project.toml in it. Name a project folder, or the main module's file; `adam init` makes a new project.
- `CL0014` The project folder given cannot be resolved to a path. Check that it exists and that the path is spelled right.
- `CL0015` `init` needs a project name and a type: `adam init <name> <exe, dll, lib or package>`. Give both.
- `CL0016` `init` was given a project type other than exe, dll, lib or package. Use one of those.
- `CL0017` `pack` found no assets folder in the project. Make the assets folder the message names and put the files to pack in it.
- `CL0018` `pack` cannot make the folder the archive goes into. Check the path and that it can be written.
- `CL0019` `pack` cannot write the archive (the message gives the reason). Check that the path can be written and that no program holds the file open.
- `CL0020` `-opt` names no optimization level (the message lists them), or a retired one (the message gives the name to write). Use a listed level.
- `CL0021` `pack` wrote the archive but cannot update its copy beside a built exe. Check that the copy can be written and that no running program holds it open.
- `CL0022` Warning: -r on a dll. A dll runs only inside a program that loads it: run that program, or debug the dll with -d and --host.
- `CL0023` Warning: -r on a lib. A lib runs only inside a program that links it: build and run that program.
- `CL0024` `cimport` was given no import spec. Name the spec file after the command.
- `CL0025` -d on a build with no debug information. Build in debug mode to debug it.
- `CL0026` -r and -d together: both run the program. Give one of them.
- `CL0027` An argument given to a command that takes none. Drop it.
- `CL0028` `build --host` without -d. It names the exe a dll is debugged in: add -d, or drop it.
- `CL0029` -d on a dll with no `--host`. A dll runs inside a program: name that program with `--host <exe>`.
- `CL0030` `--host` on a build that wrote a program. It is only for a dll: drop it.
- `CL0031` `adam editor` cannot find the editor beside adam (the message names the missing file). Install it there, from the release.
- `CL0032` The editor is there but could not be started. Check that nothing on the machine blocks it, then try again.
- `CL0033` A command or option this adam has no support for on this host (the debugger's for this host's programs, or the editor's). Use it on a host that has it.
- `CL0034` `deps` was given an action it does not have. Use add, remove or list.
- `CL0035` `deps <action>` was given too few or too many arguments (the message gives what it takes).
- `CL0036` `bench --check` was given with no `--baseline <file>`. Name the earlier results to compare with.
- `CL0037` `bench --render` was given a kernel name or a measuring option (-opt, -t, -o, --check, --baseline): --render only makes the page again from saved results, so these would be ignored. Name every results file in --render's one comma list.
- `CL0038` `check --host` with a `-t` naming another target than the host exe's. A mem module is built for its host's target: drop `-t`.
- `CL0039` Two of --locked, --offline and --frozen given together. --frozen is --locked and --offline both: give one of them.
- `CL0040` `adam package` with no verb, or a word that is none of its verbs (add, remove, update, restore, list, tree, verify, clean).
- `CL0041` `adam package <verb>` with an argument the verb does not take (one after a verb taking none, a second after add, remove or update): the project is named by --project \<folder>, never by an argument.
- `CL0042` A flag the verb does not take (--locked on list, --json on restore, --all on tree ..): `adam help package` lists which verb takes which.
- `CL0043` `adam package add` with no folder or url, or `adam package remove` with no alias.
- `CL0044` `adam package add <folder> --hash <hash>`: a hash pins a package named by url; a folder's files are not pinned.
- `CL0045` `adam package update --url <url>` or `--hash <hash>` with no alias: a url or a hash belongs to one dependency, so update names it (`adam package update physics --url ..`).
- `CL0046` `adam package export -o <dir>` where the folder cannot be resolved to a full path.
- `CL0047` `adam init <name> package` without --license, --id or --author: a new package needs all three (its license, the address it is published at, and its author). Give the one the message names.
- `CL0048` --license, --id or --author on `adam init <name> exe`, `dll` or `lib`: they make a package only. Drop it, or make a package (`adam init <name> package`).
- `CL0049` `adam init --licenses` with a name, a type or another init flag: it only lists the licenses a package's --license takes. Run it alone.
- `CL0050` `adam cimport` with --locked, --offline, --frozen or a package setting's switch (--cache-dir ...) but no --project: they say how --project's packages are restored, and with no project nothing is restored. Give --project \<folder>, or drop the switch.
- `CL0051` Two `adam stats` options that ask for different things: --files with --top (every file, or the largest ones), or --json with --template (the JSON's form is fixed). Give one.
- `CL0052` `adam stats --top` takes how many files to list: a whole number, 1 or more.
- `CL0053` `adam stats --exclude` takes a folder's own name (`tests`), never a path or a wildcard. Give the option once for each name.
- `CL0054` The program was built for WebAssembly, and what opens it is not beside adam: the editor's Electron (the message names the file). Install adam with its editor, or put the program's folder on any web server.

## CP

- `CP0001` The import spec cannot be read, or is not valid TOML (the message gives where). Check that the file is there and fix the TOML.
- `CP0002` The import spec lacks a key it needs (the message names it). Add it.
- `CP0003` An import spec key holds the wrong kind of value (the message says what it must be). Fix the value.
- `CP0004` A key or table the import spec does not know (the message lists the ones it takes). Check its spelling, or remove it.
- `CP0005` The import spec is in a format this adam does not read (the message gives the formats it reads). Use a newer adam, or a spec of a format it reads.
- `CP0006` A unit name that is not valid: a unit name is identifiers joined by `.`, none of them an Adam keyword. Fix the name.
- `CP0007` A linkage other than static or dll. Use one of those.
- `CP0008` A triple Adam has no target for (the message lists the targets). Use one of them.
- `CP0009` A folder the import spec names does not exist. Fix the path, or create the folder.
- `CP0010` A define, undefine or C name that is not valid. A define is NAME or NAME=value, and every name is a C identifier. Fix it.
- `CP0011` A rename to an Adam name that is not valid: an Adam name is an identifier and no Adam keyword. Choose another name.
- `CP0012` An `[[insert]]` with no anchor, or more than one. It takes exactly one of before, after or replace.
- `CP0013` An `[[insert]]` whose occurrence is below 1. Occurrence counts the anchor's matches from 1.
- `CP0014` An empty text where a name is wanted (a target, a header or another name; the message names the key). Fill it in, or remove the entry.
- `CP0015` The file given to cimport is no import spec: its name must end the way the message says. Name the spec file, or rename it.
- `CP0016` A header folder (one of the spec's includes, or a system header folder) cannot be opened. Check that it exists and can be read.
- `CP0017` A header that none of the folders searched holds (the spec's includes, then the system headers). Add its folder to the spec's includes, or fix the name.
- `CP0018` A header was found but cannot be read. Check that the file can be read.
- `CP0019` A conditional (#if, #ifdef, #ifndef) with no #endif before the end of its file. Close it in the same file.
- `CP0020` An #elif, #else or #endif with no #if open. Remove it, or add the #if.
- `CP0021` An #elif or #else after the #else of the same conditional. Put it before the #else, or close the conditional first.
- `CP0022` A `#` line that is no preprocessor directive. Fix its spelling, or remove it.
- `CP0023` A macro name missing where one is wanted (#define, #undef, #ifdef, `defined`), or one that is not a name (`defined` itself is none). Give a macro name.
- `CP0024` A function-like macro whose parameter list is not valid: identifiers or `...` separated by `,`, then `)`. Fix the list.
- `CP0025` A `#` in a function-like macro not followed by one of its parameters. `#` makes a string of a parameter: name one after it.
- `CP0026` A `##` at the start or the end of a macro body. It pastes two tokens: put it between them.
- `CP0027` A function-like macro call with no closing `)`. Close the call.
- `CP0028` A macro called with the wrong number of arguments (the message gives both counts). Pass as many as the macro takes.
- `CP0029` A `##` paste whose two tokens do not make one valid token. Paste tokens that do, or drop the `##`.
- `CP0030` An #if or #elif expression that is empty or not valid. Write a valid integer expression there.
- `CP0031` Division by zero in an #if expression. Fix the expression.
- `CP0032` An #include with no header name. Write it as `<name>` or `"name"`.
- `CP0033` Includes nested too deep, most likely an include cycle. Give the header an include guard, or break the cycle.
- `CP0034` An #error the headers reach, with its text. The headers refuse this set of defines or this target: fix the defines in the import spec.
- `CP0035` Warning: a #warning the headers reach, with its text. Read it; the import goes on.
- `CP0036` Warning: a macro defined again with another body. The later one is used: check which the headers mean, or the spec's defines.
- `CP0037` A #line that is not valid: it takes a line number from 1, then an optional "file name".
- `CP0038` A preprocessor builtin used where it is not taken: it needs its argument in `( )`, or is taken only in #if and #elif. Use it there, that way.
- `CP0039` _Pragma that is not valid: it takes one string literal in `( )`.
- `CP0040` A target named twice in targets. Name each target once.

## CR

- `CR0001` A parameter or a result of a routine of a JavaScript file has a type JavaScript has no value for (the message names it). Give a record's fields one by one, or its address as a `ptr`; take an array as `const array of` a number, give one as `array of` a number. A closure crosses when each of its own values does: numbers, bool, string and JSObject.
- `CR0002` A routine of a JavaScript file takes a `var` parameter, but JavaScript cannot change a variable of its caller. Return the value instead.
- `CR0003` Only a routine or a JSObject variable can come from a JavaScript file: not a variable of another type, a type or an `extend`, nor a routine with `...`. Take what the file exports as a `JSObject` (System.JS), or write a routine there that gives what is needed.
- `CR0004` A routine of a JavaScript file takes a closure, which JavaScript may keep and call: System.JS holds it for as long as JavaScript does. Add `System.JS` to the import line.

## DB

- `DB0001` The program to debug does not exist. Build it first, or fix its path.
- `DB0002` The program could not be started under the debugger (the message gives the system's reason). Check that it is a program for this host and can be run.
- `DB0003` A debugger request made in a state that does not take it: starting a program already started, or resuming one that is not stopped at an event.
- `DB0004` A thread id the program does not have (the thread may have ended). Use a thread the debugger lists.
- `DB0005` A thread's registers could not be read or written, or the registers given are not the ones read from that thread (the message gives the reason).
- `DB0006` The program's memory could not be read or written at that address (the message gives the reason). Check the address: it must be memory the program has.
- `DB0007` A breakpoint could not be put at that address (the message gives the reason). Put it on a line with code.
- `DB0008` The program could not be paused (the message gives the system's reason).
- `DB0009` The debugger lost the program while waiting on it or resuming it (the message gives the system's reason). Start the debug session again.
- `DB0010` A module's debug information could not be loaded, or it has none. Build the program as a debug build: it writes the debug information.
- `DB0011` A stack walk asked for before any module's debug information was loaded. Start the program under the debugger first.
- `DB0012` A stack walk given registers that were not read from a thread of this program. Read them from the thread first.
- `DB0013` A debugger request that needs the program stopped (the message names it), made while it runs. Pause it, or wait for a breakpoint.
- `DB0014` A debugger request made with no program being debugged. Start one first.
- `DB0015` The program ended before it reached its entry: it stopped while it was being loaded. Run it outside the debugger to see why.
- `DB0016` A module the program built and placed in memory came up without its lines (its debug file could not be read or held none, or the event telling of it could not be read): it runs, but a breakpoint in it does not stop.

## DG

- `DG0001` The build reached its error budget (the number in the message) and shows no more errors. Fix the errors shown, the first ones first: later errors are often caused by an earlier one, and build again.
- `DG0002` Internal: the compiler reported a diagnostic whose code is not two capitals and four digits. This is a compiler bug, not a fault in your code: please report it with the source that shows it.
- `DG0003` Internal: a diagnostic's message and its arguments do not match (the message gives the counts). This is a compiler bug, not a fault in your code: please report it with the source that shows it.

## DR

- `DR0001` Warning: the folder of adam cannot be told, so the standard library's folder is not searched for imports. Run adam from its own install folder, with res beside it.
- `DR0002` The main module's (or unit's) path cannot be resolved. Check that the file exists and that the path is spelled right.
- `DR0003` Internal: one compile checks one program, and a second was asked of it. This is a compiler fault: report it.
- `DR0004` The program's target triple names no target Adam has. Use one of the targets the message lists.
- `DR0005` Warning: the folder of adam cannot be told, so the runtime's folder is not searched for the runtime unit. Run adam from its own install folder, with res beside it.
- `DR0006` Adam has the target but generates no code for it yet. Build for one of the targets the message lists.
- `DR0007` The output folder cannot be made. Check the path and that it can be written.
- `DR0008` The exe cannot be written. Check that its folder can be written and that the exe is not running or held open.
- `DR0010` project.toml's type (exe, dll or lib) is not the kind its main module declares. Make the two agree: fix the type, or the main module's `module` line.
- `DR0011` A unit's compiled .acu cannot be written. Check that the output folder can be written and that no program holds the file open.
- `DR0012` A unit's compiled .acu cannot be read back (for the link, or to bring its source's size and time up to date). Build again; if it repeats, delete the output folder and build from clean.
- `DR0013` The file --emit-ir writes cannot be written. Check that its folder can be written.
- `DR0014` The project's assets archive cannot be copied beside the exe. Check that the exe's folder can be written and that no running program holds the copy open.
- `DR0015` A dll's import library cannot be written. Check that the output folder can be written and that no program holds the file open.
- `DR0016` A lib's static library cannot be written. Check that the output folder can be written and that no program holds the file open.
- `DR0017` The C header of a dll or lib cannot be written. Check that the output folder can be written.
- `DR0018` A debug build's debug file cannot be written. Check that the output folder can be written and that no debugger holds the file open.
- `DR0019` The binding unit of a dll or lib cannot be written. Check that the output folder can be written.
- `DR0020` The exe (or dll) was written but cannot be made executable. Check the output folder's file system and permissions.
- `DR0021` A dll project the build depends on ([deps]) cannot be copied beside the exe. Check that the output folder can be written and that no program holds the dll open.
- `DR0022` The main module handed to `adam build` is a mem module, which only the program hosting it compiles, at run time (Adam.Embed). Build the host program instead.
- `DR0023` The file handed to `adam cheader` is no unit: its header is of the unit a C host shares with its mem modules (its `external mem` declarations). Give that unit's file.
- `DR0024` An embedding lib (`[embed]` libAdam) carries the objects of the vendored C libraries its units link, and one of them cannot be read as a static library. Restore the release's res/libs/vendor folder.
- `DR0025` A dll's, lib's or shared unit's Pascal unit (\<name>.pas, written beside its C header) cannot be written: the folder cannot be made or the file written. Check that the output folder is writable and not held by another program.
- `DR0026` The build record (\<main>.build in the output folder's acu part: what the build read and wrote, so the next build of it can tell nothing changed) cannot be written. Check that the output folder is writable and not held by another program.
- `DR0027` A package's file a [dependencies.\<alias>] table lists (`files`) cannot be copied beside the exe. Check that the output folder can be written, that the disk has room and that no program holds the copy open.
- `DR0028` A package's file a [dependencies.\<alias>] table lists (`files`) lands where this build writes another file: the exe itself, the assets archive, a dll, or another package's file of the same path. Take one of them out of `files`.
- `DR0029` A file `@copydll` or `@copyfile` names cannot be copied beside the program. Check that the file is still there, that the output folder can be written, and that no program holds the copy open.
- `DR0030` A file `@copydll` or `@copyfile` names would replace another file this build puts beside the program: the program itself, its assets archive, or another file of the same name. Rename one of them, or take one out.
- `DR0031` The main module is a mem module and the target is one whose programs cannot compile Adam code while they run (every wasm64 target): no host could ever load it. Build it for a target adam itself runs on, or make it a `module dll`.
- `DR0032` An import that reaches the other world: a wasm program importing a unit that needs a native library or an operating system, or a native program importing one that needs what only a browser has. The message names the unit and how the program gets to it. Import a unit both have (a unit in plain Adam builds for every target), or put the import under `@ifdef` for the targets that have it.
- `DR0033` An `external` of the program's own that names a library of the other world: a native library in a wasm program, or a browser's in a native one. Put the declaration under `@ifdef` for the targets that have the library.
- `DR0034` A file that goes beside the program (a WebAssembly program's script or page) cannot be written. Check that the output folder can be written and that nothing holds the file open.
- `DR0035` A public routine of a wasm dll has a name that the JavaScript written beside the dll gives something else: `LoadAsync` beside a routine `Load`, `memory`, `adam_end`. Rename it.
- `DR0036` The build packs the project's assets by itself (`auto = true` in project.toml's `[pack]`) and could not (the message gives the reason). The build stops, so the program never runs with old assets. Close the program that holds the file, or name an output folder outside the assets.

## DV

- `DV0001` Dev command: the editor's source folder is not there. Check the path.
- `DV0002` Dev command: the editor's package.json cannot be read as a JSON object. Fix the file.
- `DV0003` Dev command: the editor's archive cannot be made: its source folder holds no file, a file in it cannot be read, or the archive cannot be written.
- `DV0004` Dev command: a `resources\app` folder is beside the archive, and Electron loads it before app.asar. Remove that folder.
- `DV0005` Dev command: the editor's program is not there. Check the path.
- `DV0006` Dev command: the editor's icon is no icon file. Give a valid .ico.
- `DV0007` Dev command: the editor's program could not be stamped with its version and icon (the message gives the system's reason). Check that it is not running.

## EB

- `EB0003` A mem module, or a unit it imports, uses `@linklibrary` or `@addlibrarypath`, which read a static library from the disk where it is compiled. The host links what the module uses: share it with `external mem`.
- `EB0005` The text compiled at run time is not a mem module. Start it with `module mem <name>;`.
- `EB0006` A mem module, or a unit it imports, uses `@addmodulepath`: its units come only from where its host says (EmbedContext's AddModulePath / AddModuleSource).
- `EB0007` A mem module's `@addresdata` file is in none of the places its host gave (EmbedContext's AddModulePath / AddModuleSource): the file is read from there, never from a disk path. Put the file in one of them, or fix its name.
- `EB0008` A mem module, or a unit it imports, gives a setting its host decides: `@optimize`, `@target`, `@outputpath`, `@copydll`, `@copyfile`, `@addverinfo`, a `@vi*`, `@exeicon` or `@subsystem`. The module is built into the host's memory at the host's target and optimization level and writes no file: remove the directive.

## EF

- `EF0001` A static library cannot be read. Check that it is there and can be read.
- `EF0002` An object in a static library is built for another machine, or is no relocatable object (the message gives both). Link a library built for this target.
- `EF0003` A symbol defined twice: a second object defines it again (the message names both). Link only one of the objects or libraries that define it.
- `EF0004` An object holds something adam does not link (the message says what). Build the library without it, or use another build of it.
- `EF0005` An object is damaged (the message says how). Build or copy the library again.
- `EF0006` An object has a relocation into a section the link left out. Link the object that keeps that section, or build the library again.

## EL

- `EL0002` A symbol is used but nothing defines it: not the program, its static libraries or the shared libraries it links. Link the library that defines it, or fix the name.
- `EL0003` A library, or the C runtime's version table, is not found in the library paths (the message gives where it looked). Add its folder to the library paths, or fix the name.
- `EL0004` A library named with a folder. Name it by its file name, and add its folder to the library paths.
- `EL0005` A relocation does not reach its target: the distance does not fit in its bits. Build the C object again with -fPIC.
- `EL0006` A shared library's data reached without a GOT slot: an exe reaches shared data only through one. Build the C object with -fPIC.
- `EL0007` An object's .eh_frame holds a record adam cannot read. Build the C object again, or report the object that shows it.
- `EL0008` A version table (the C runtime's, or a shared library's) is damaged, or lacks its start routine. Install adam's res folder again from the release.
- `EL0009` A C routine that takes a C stream (FILE *) which System.HookIO does not hook, in a program that uses System.HookIO: a stream it opened would reach the C runtime's own code. Use a stream routine System.HookIO hooks instead.
- `EL0010` The file found for a library is no shared library for the target: a text file that points at the real one (some Linux systems keep one under the .so name), a damaged file, or a library of another machine. Name the real file whole, such as "libfoo.so.6", or copy the right one into the library path.

## EM

- `EM0001` A mem module imports a name nothing provides: the host neither exports it (its runtime, its `external mem` declarations) nor bound it with AddSymbol, or the system cannot load a library the module names (`external "user32"`) or finds no such name there. Reported by the mem link at the declaration that needs it. Mark it `external mem` in the host, bind it before Compile, or fix the library.
- `EM0003` The system gave no memory for a mem module, or refused to set its pages' access.
- `EM0004` The system refused a mem module's unwind table, so a raise could not cross it.
- `EM0005` The host carries no declarations of the runtime for its mem modules to compile against: its build packs them (any program importing Adam.Embed), so it was built by a compiler that does not. Build the host again.
- `EM0006` A unit a mem module imports is in none of the places its host added (AddModulePath, AddModuleSource), which are the only places searched: this hint, beside the parser's "unit not found", lists them. Add the unit there, or add the place that holds it.
- `EM0007` A mem module imports a std unit its host's source does not declare (this hint, beside the parser's "unit not found"): std code exists once, in the host (its exe keeps and exports what its own code uses), so a mem module takes a std unit only from its host, never compiled into itself. Import the unit in the host (and use what the module calls).
- `EM0008` A `keep` variable of the module swapped in was not given its value from the module before (this warning, from Swap): the old one keeps a variable of that name whose type changed, or the value may hold code of the old module (an object, interface or closure type it declares, a routine value), so the new module's initializer sets it. Keep the type, or keep only values of the host's types and plain data.
- `EM0009` The host a mem module is checked against (`adam check --host`, a mod folder's `[embed] host`) cannot be read: it is missing, it is no x86_64 PE32+ image or ELF64 executable, or its table of packed units runs past the file. Name the host's exe.
- `EM0010` The program a mem module is checked against is no embedding host: it exports no table of packed units (a program importing Adam.Embed does), or it was built by an adam that did not export it. Build the host again, then check.

## EO

- `EO0001` An ELF object is damaged (the message says how). Build or copy it again.

## EX

- `EX0001` A library named with a folder. Name it by its file name, and add its folder to the library paths.
- `EX0002` A library is not found in the library paths (the message gives where it looked). Add its folder to the library paths, or fix the name.
- `EX0003` A library file cannot be read. Check that it is there and can be read.
- `EX0004` A file linked as a DLL is no PE image (the message says why). Check the file named.
- `EX0005` A DLL that is no 64-bit (PE32+) image. Link the DLL's 64-bit build.
- `EX0006` A DLL or import library is damaged: its headers or a table lie outside its bytes. Copy it again.
- `EX0007` An import library that imports from two DLLs: one import library is one DLL's. Use one import library per DLL.

## FO

- `FO0001` A static library cannot be read. Check that it is there and can be read.
- `FO0002` A member of a static library is built for another machine than the target's. Link a library built for this target.
- `FO0003` A symbol defined twice: a second object defines it again (the message names both). Link only one of the objects or libraries that define it.
- `FO0004` A member holds something adam does not link (the message says what). Build the library without it, or use another build of it.
- `FO0005` A member of a static library is damaged (the message says how). Build or copy the library again.
- `FO0006` A member has a relocation to a symbol in no section the program keeps. Link the object that defines it, or build the library again.

## LK

- `LK0001` A symbol is used but nothing in the program defines it. Link the library that defines it, or fix the name.
- `LK0002` A DLL built for another machine than the target's. Link the DLL built for this target.
- `LK0003` A routine or variable its DLL does not export. Check the name, and the DLL its `external` names.
- `LK0004` The program's image would be past the 2 GB a 64-bit image holds. Make the program smaller: move large data out of it, to a file it loads.
- `LK0006` The exception table is no run of whole entries: a piece of it (the message names it), most likely from a C object, breaks it. Build that object again.
- `LK0007` The `@exeicon` file cannot be read, or holds no icon. Give a valid .ico file.
- `LK0008` Warning: an object's debug information cannot be merged into the program's PDB (the message says why). The program links; that object is not debuggable.
- `LK0009` A C routine that takes a C stream (FILE *) which System.HookIO does not hook, in a program that uses System.HookIO: a stream it opened would reach the C runtime's own code. Use a stream routine System.HookIO hooks instead.
- `LK0010` A package names a DLL or an import library as a static library for the build's target: a package ships static libraries only (an archive of COFF x64 objects). The report is at the file and names its package.

## LW

- `LW0001` The code generator does not handle this construct yet (the message names it). This is a gap in the compiler, not a fault in your code: please report it with a small program that shows it.
- `LW0002` The `@exeicon` file is no usable icon: it does not start with an icon directory, holds no image, is cut short, or its largest image is no BMP or PNG image the compiler can read (the message says which). Point `@exeicon` at a valid Windows icon file.

## LX

- `LX0001` A string or character literal has no closing quote before the end of its line. Close it on the same line; for text over several lines use a raw string (`R"(...)"`) or join pieces with `+`.
- `LX0002` A raw string `R"delim(` has no matching `)delim"` before the end of the file. Close it with `)`, the same delimiter it opened with, and the quote.
- `LX0003` A block comment is not closed before the end of the file. Add its closing `*/`; block comments do not nest, so the first `*/` ends the comment.
- `LX0004` A character that starts no token: Adam's syntax has no use for it outside a string literal or a comment. Remove it, or put it inside a string or a comment.
- `LX0005` A malformed number: a digit its base does not allow, a digit separator `'` that does not stand between two digits, an unknown suffix, an exponent with no digits, or a hex float with no `p` exponent. Fix the literal as the message says; a float64 takes no suffix, a float32 takes `f`.
- `LX0006` A number too large for any type: an integer past uint64 (the largest integer type), an integer past int64 written without the unsigned form the message shows, or a float past float64's range (about 1.8e308). Use a smaller value, or write the integer the way the message shows to make it unsigned.
- `LX0007` A decimal number starts with 0 (`017`). Adam has no octal literals, so a leading zero is refused rather than misread: drop the leading zeros (the message shows the decimal value), or write a hex or binary value with its `0x` or `0b` prefix.
- `LX0009` An `@` with no directive name after it. Write the name straight after the `@` (`@ifdef DEBUG`), or remove the stray `@`.
- `LX0010` A raw string's delimiter (the text between `R"` and `(`) is too long or holds a character it may not: at most 16 characters, none of them a parenthesis, a backslash, a blank or a control character. Pick a short delimiter of plain characters.
- `LX0011` The source holds a byte that is not valid UTF-8 (the message shows it). Adam reads source as UTF-8: save the file as UTF-8 in your editor, or replace the damaged text.
- `LX0201` Warning: blanks stand between a line-ending `\` and the newline. The lines are still joined, but the blanks are easy to miss: remove them so the `\` ends the line.
- `LX0202` Warning: a block comment's closing `*/` is split by a line splice (`*`, then `\` and a newline, then `/`). The comment still ends there: write `*/` on one line.
- `LX0203` Warning: a comment opener inside a block comment. Block comments do not nest, so the first `*/` ends the whole comment and what follows is read as code: remove the inner opener, or comment the lines with `//`.

## OB

- `OB0001` A COFF object is damaged (the message says how). Build or copy it again.

## PJ

- `PJ0001` project.toml cannot be read or parsed (the message gives the reason). Check that the file is there and is valid TOML.
- `PJ0002` project.toml lacks a key a project needs (the message names it). Add it.
- `PJ0003` A project.toml key holds the wrong kind of value (the message says which it must be, for example a string or an integer). Fix the value.
- `PJ0004` Warning: project.toml has a key or table Adam does not know, and it is ignored. Check its spelling, or remove it.
- `PJ0005` The project name is not valid (the message gives the reason). Choose a name that passes.
- `PJ0006` The project type is not exe, dll or lib. Use one of those.
- `PJ0007` The main module path in project.toml is not valid (the message gives the reason). Fix the path.
- `PJ0008` The main module project.toml names does not exist. Fix the path, or create the file.
- `PJ0009` The output folder in project.toml is not valid: it is the project folder itself, or inside a folder the project keeps for itself (the message names it). Name another folder.
- `PJ0010` The pack password holds a character that is not printable ASCII (the message gives its position). Use printable ASCII only.
- `PJ0011` project.toml is in a format this adam does not read (the message gives the formats it reads). Use a newer adam, or a file of a format it reads.
- `PJ0012` project.toml cannot be saved. Check that its folder can be written and that no program holds the file open.
- `PJ0013` The search for a project.toml above a path failed (the path cannot be resolved). Check the path.
- `PJ0014` `init` found the new project's folder already there. A new project needs a folder of its own: choose another name, or move the folder.
- `PJ0015` `init` cannot create a folder or file of the new project, or cannot read its docs template in res/init/docs (the message says which). Check that the place can be written and the template is there.
- `PJ0016` `init` cannot make a pack password: the system's secure random generator failed. Try again.
- `PJ0017` A [deps] entry names a folder that holds no project.toml (the message gives the folder). Fix the folder, relative to the project's own.
- `PJ0018` A [deps] entry's name is not the name of the project in its folder (the message gives both). The key is the dependency's project name: spell it as its project.toml does.
- `PJ0019` A [deps] entry names an exe project. A dependency is a dll or a lib project: a program cannot be built into another.
- `PJ0020` The [deps] entries form a cycle (the message gives the chain). A project cannot depend on itself, directly or through another: break the cycle.
- `PJ0021` `deps add` found the name already in [deps]. Remove it first, or choose another.
- `PJ0022` `deps remove` found no such name in [deps] (`adam deps list` shows the names).
- `PJ0023` `adam build` was given a mod folder (its project.toml has [embed] host): its mem modules are built by their host at run time. Check one with `adam check <mod> --host <exe>`.
- `PJ0024` `adam build` was given a package folder (its project.toml has [package] and no [project] type or main): a package is used by the projects that depend on it, so it has no main module of its own. Build a program in it, such as its test program (`adam build tests/<name>_tests.adam -r`).

## PK

- `PK0001` A package-manager key of project.toml holds the wrong kind of value (the message names the key and the kind it needs). Write the value in that kind.
- `PK0002` project.toml lacks a key a package needs (the message names it): a published package ([package] present) needs project.version, package.schema, package.id and package.paths. Add it.
- `PK0003` A package-manager table ([package], [exports], [targets.\<triple>], [dependencies.\<alias>]) holds a key Adam does not know. Remove it or fix its spelling.
- `PK0004` package.schema is not a schema Adam reads. Write `schema = 1`.
- `PK0005` A version (project.version or package.minimum_adam_version) is not Semantic Versioning 2.0.0 (the message says why). Write MAJOR.MINOR.PATCH, such as 1.2.0.
- `PK0006` package.id is empty or holds a byte other than printable ASCII with no blank. Write a publisher-qualified id such as github.com/example/AdamPhysics.
- `PK0007` package.paths does not list "project.toml": a package always ships its manifest. Add it to paths.
- `PK0008` A member path (package.paths, exports.unit_paths, targets.\<triple>.libraries, dependencies.\<alias>.files) is not portable (the message says why): relative, '/' between parts, each part ASCII letters, digits, '.', '_', '-' or spaces, no Windows device name. Rename it.
- `PK0009` Two member paths name the same file or folder when case is ignored (the message names both): they clash on Windows and macOS. Rename one.
- `PK0010` An exports.unit_paths or targets.\<triple>.libraries path is not inside package.paths, so the package would not ship it. Add it (or a folder holding it) to paths.
- `PK0011` An exports.unit_paths folder or a targets.\<triple>.libraries file is not in the package's folder. Add it, or fix the path.
- `PK0012` A [targets.\<triple>] table names a triple Adam has no target for (the message lists the ones it has). Use one of them.
- `PK0013` A dependency's alias (the key after `dependencies.`) is not a letter or '_' followed by letters, digits or '_'. Rename it.
- `PK0014` Two dependency aliases differ only in case (the message names both). Rename one.
- `PK0015` A dependency names neither url + hash nor path, or both, or url without hash (or hash without url). Give it exactly url and hash, or path alone.
- `PK0016` A dependency's url does not start with https://. Packages are fetched over HTTPS only.
- `PK0017` A dependency's hash is not adam-tree-v1: followed by 64 lowercase hex digits. Copy the hash the package's publisher gives (or that adam prints for the archive).
- `PK0018` A dependency's path is absolute (it starts with '/', '\' or a drive). Write it relative to the project's folder.
- `PK0019` A package fetched by url names a dependency by path: a downloaded package may never reach into the folders of the machine it lands on. Its publisher must use url + hash.
- `PK0020` A project used as a dependency has no [package] table, so it is not a package. Add [package] to it (schema, id, paths) and project.version.
- `PK0021` A package's file list names one member path twice. The list is made of package.paths with overlaps dropped, so this is a fault in the tool that made it.
- `PK0022` A package file cannot be opened or read through its source. Check that it is there and readable.
- `PK0023` A package file changed size while it was hashed (something wrote to it). Hash again once nothing writes to the package's files.
- `PK0024` The package zip cannot be opened or is no valid zip (no end record, cut short, a bad directory). Fetch it again.
- `PK0025` The package zip is larger than the compressed limit.
- `PK0026` The package zip holds more entries than the entry limit.
- `PK0027` An entry's name is no portable package path (absolute, a drive, '\', '.' or '..' parts, a device name, other characters). The message gives the reason.
- `PK0028` An entry's path has more parts than the limit.
- `PK0029` An entry's path is longer in bytes than the limit.
- `PK0030` An entry is encrypted: a package is never encrypted.
- `PK0031` An entry is compressed by a method Adam does not read (only stored and deflated).
- `PK0032` An entry is a link, a junction or a special file: a package holds files and folders.
- `PK0033` An entry's local header names it another way than the central directory.
- `PK0034` Two entries have the same name.
- `PK0035` Two names are equal when case is ignored (they would be one file on some systems).
- `PK0036` A name is both a file and a folder.
- `PK0037` Neither project.toml at the root nor one folder holding it with nothing beside it.
- `PK0038` A file is larger than the per-file limit.
- `PK0039` The files together are larger than the unpacked limit.
- `PK0040` project.toml is larger than the manifest limit.
- `PK0041` The staging folder cannot be made new: something is there, or its parent is missing.
- `PK0042` A file or folder cannot be made in the staging folder.
- `PK0043` An entry's bytes cannot be read: the archive is damaged or a CRC does not match.
- `PK0044` An entry unpacks to another size than the directory records.
- `PK0045` project.toml is no valid TOML.
- `PK0046` A path of package.paths names no file and no folder holding a file.
- `PK0047` The package cache's folders cannot be made (no user cache folder is known and ADAM_CACHE_DIR is not set, or the folder cannot be written). Set ADAM_CACHE_DIR to a folder this user can write.
- `PK0048` Another adam holds a lock of the package cache longer than adam waits. Wait for it to end.
- `PK0049` A lock file of the package cache cannot be opened or locked.
- `PK0050` A text given as a package hash is no adam-tree-v1 hash.
- `PK0051` The files staged for the cache cannot be made into its payload.
- `PK0052` A fetched package's files hash to another value than the dependency pins: the bytes fetched are not the package that was pinned.
- `PK0053` A cache entry's metadata.toml cannot be written.
- `PK0054` A staged entry cannot be renamed into its place in the cache.
- `PK0055` A cached package holds a link or a special file: the entry was moved to quarantine.
- `PK0056` A cached package holds a file its package.paths does not select: the entry was moved to quarantine.
- `PK0057` A cached package's project.toml cannot be read, or a file it selects is missing: the entry was moved to quarantine.
- `PK0058` A cached package's files hash to another value than its entry's: the entry was moved to quarantine.
- `PK0059` A damaged cache entry cannot be moved to quarantine.
- `PK0060` A folder of the package cache cannot be removed by a clean.
- `PK0061` The dependencies form a cycle: a package depends, through the chain the message shows, on itself. Remove one of the dependencies in the chain.
- `PK0062` Two different packages with one package.id are needed (the message shows both chains, versions and hashes): a build holds one revision of a package. Pick releases of the packages in the chains that use the same revision of it.
- `PK0063` A package needs a newer adam than this one (package.minimum_adam_version). Install that version of Adam or later, or use an older release of the package.
- `PK0064` A package declares [targets.\<triple>] tables, none of them for the build's target. Build for a target it lists, or ask its publisher for one.
- `PK0065` A dependency chain is deeper than the resolver's depth limit (64 by default).
- `PK0066` The dependencies hold more packages than the resolver's node limit (1024 by default).
- `PK0067` A dependency's project.toml cannot be read as TOML (the message says why).
- `PK0068` A dependency's project.toml is no valid package manifest (its own reports come first).
- `PK0069` A dependency named by path names no folder. Fix the path: it is relative to the folder of the project.toml naming it.
- `PK0070` A dependency fetched by url is not in the package cache, and nothing is fetched here.
- `PK0071` A package download was refused before or while it ran: credentials in the URL, a non-public address (private package hosts need a roots file of your own), a redirect off https, a malformed URL. Fix the dependency's url.
- `PK0072` A package could not be downloaded: no address, no connection, a TLS failure, a timeout, too many redirects, a cut transfer (transient ones tried again first). Check the network and the url.
- `PK0073` The server answered with a status other than 200 (after trying a 429 or 5xx again): there is no package at that url for this request.
- `PK0074` The package zip is larger than the archive limits allow.
- `PK0075` The run's downloads together pass the restore total (4 GiB by default).
- `PK0076` The trusted root certificates cannot be loaded, so nothing can be fetched.
- `PK0077` Private package hosts were allowed with the bundled roots: they are allowed only with a trusted roots file of your own.
- `PK0078` The download cannot be written into the cache's staging folder.
- `PK0079` The project's lock file cannot be read as TOML (the message shows the parser's words). Delete it: a build writes it again from the manifests.
- `PK0080` The project's lock file is TOML but not a lock this adam reads (a key missing or of the wrong kind, another schema). Delete it: a build writes it again from the manifests.
- `PK0081` A dependency named by path is in a folder no relative path reaches from the project (on another drive), so the lock cannot record it. Move the package beside the project.
- `PK0082` Another adam is changing this project (its lock is held past the wait): try again once it is done.
- `PK0083` The project's lock file cannot be made or locked (the folder is read-only?).
- `PK0084` A file of the project cannot be written, copied or replaced: nothing was changed (the change was rolled back).
- `PK0085` An earlier adam stopped in the middle of changing the project, and a file it changed was edited since: that file is left as it is and the journal kept. Check the file, then delete the journal the message names.
- `PK0086` The journal an earlier adam left is not one this adam reads: it is kept. Check the project's files, then delete the journal the message names.
- `PK0087` The build asks for the lock file as it is (--locked / --frozen) and the project has none: build once without it to write project.lock, then keep it with the project.
- `PK0088` The build asks for the lock file as it is (--locked / --frozen) and it no longer holds the project's packages: build once without it to write it again.
- `PK0089` --frozen takes only packages pinned by hash: a package named by path is not.
- `PK0090` The project's project.toml or project.lock cannot be read, or project.toml is not TOML.
- `PK0091` Two packages of the build hold a unit file of the same name (case aside), so an import of it could mean either. A package's units are named after its project (`name = "AdamPhysics"`: every unit AdamPhysics.*): the message names both packages.
- `PK0092` A package's unit folder (exports.unit_paths) cannot be read.
- `PK0093` A static library a package names for the build's target ([targets.\<triple>] libraries) cannot be read, or is no static library (an ar archive: `.a`, or a `.lib` holding objects). A thin archive is refused too: its members are files outside the package. For a WebAssembly target the file may be a `.js` or a `.wasm` as well. The report is at the library's file and names its package.
- `PK0094` project.toml cannot be read or is not TOML, so the package settings in its [packages] table are unknown. Fix the file the message names.
- `PK0095` project.toml's [packages] holds a key no setting has, or is no table. Check its spelling: the message lists every key.
- `PK0096` A package setting was given the wrong kind of value: a path is a string, a yes / no setting is true or false, every other one a whole number.
- `PK0097` A package setting's number is outside what it takes (the message gives the range).
- `PK0098` A package setting's path resolves to nothing, or its url is no https url. Check the value.
- `PK0099` adam package add / remove cannot make its change to project.toml: the alias is no alias, a dependency of that alias is there already (add) or not there (remove), or the file's dependencies are written in a form the change cannot follow. Nothing is written.
- `PK0100` adam package add was given no --as, and the package's project name is no dependency alias: give one with --as.
- `PK0101` adam package add names a folder that cannot be written relative to the project's folder (another drive): a dependency's path is always relative.
- `PK0102` adam package update fetched a package whose package.id is not the one the dependency had: an update keeps the package and moves its pin; to take another package, remove the dependency and add the new one. Nothing is written.
- `PK0103` adam package update names a dependency named by path: its folder is used as it is, so there is no pin to update.
- `PK0104` A warning: adam package update fetched the same version of a package with other files (another hash): its publisher changed a release in place. Check it before you keep it.
- `PK0105` The package cache's copy of a dependency was damaged (the warning before this says how) and set aside, and nothing is fetched here (verify, an offline or frozen build, the editor): run adam package restore to fetch it again from its url.
- `PK0106` project.toml cannot be parsed
- `PK0107` A selected path holds a link, a junction or a special file, or a folder cannot be listed
- `PK0108` A package.paths entry selects no file
- `PK0109` The zip would land inside a path package.paths selects
- `PK0110` The output folder cannot be made
- `PK0111` The zip cannot be written
- `PK0112` The zip read back as a fetched package hashes to another value than the folder
- `PK0113` The package index is no TOML, or not an index of a format adam reads
- `PK0114` An entry of the package index breaks one of its rules
- `PK0115` The package index has no package of that name
- `PK0116` The package index has no such version of that package
- `PK0117` With no output folder given, the package's [project] output is no string or names no valid output folder (Adam.Package.Paths' IsOutputFolderPath, a build's own rule)
- `PK0118` `adam init <name> package`: the name is no project name (an identifier, no Adam keyword in any case, no Windows device name). Give another.
- `PK0119` `adam init <name> package`: the folder \<name> is already there. A new package needs a folder of its own: give another name, or run it somewhere else.
- `PK0120` `adam init <name> package --license <id>`: adam has no text for that license. Give one of the ids the message lists (SPDX ids), or add the license's text to res/init/licenses (its README.txt says how).
- `PK0121` `adam init <name> package --id <id>`: the id is no package id (printable, no blanks). Give the address the package is published at, like github.com/\<owner>/\<name>.
- `PK0122` `adam init <name> package --author ""`: the LICENSE's copyright line needs a name.
- `PK0123` A folder or file of the new package cannot be made, a license text cannot be read, or today's date cannot be read (the message says which).
- `PK0124` package.description, package.library or package.library_version is an empty string (the message names the key). Write its text, or leave the key out.
- `PK0125` `adam init <name> package --description ""`: a published package needs a one-line summary (the package index, the README table and adam package search show it).
- `PK0126` adam init \<name> package -o \<folder> names an output folder a project may not have: it must lie inside the package's folder, never be the folder itself, never inside src or assets. Name another (or none: output).
- `PK0127` A package being exported has no package.minimum_adam_version: every published release states the oldest adam it needs, so an older adam refuses it at restore (PK0063) instead of failing on what it lacks. Write the oldest adam its tests pass on; adam init writes the running adam's version.
- `PK0128` The version of the package named needs a newer adam than this one (its minimum_adam_version). Install that version of Adam or later, or name an older release.
- `PK0129` Every full release of the package needs a newer adam than this one. Install a newer Adam.
- `PK0130` A `files` entry of a [dependencies.\<alias>] table names no file of that package (a folder is no file). Write the path as the package's folder holds it, such as `models/small.gguf`.

## PR

- `PR0001` The parser expected one thing and found another (the message names both): a missing `;`, `end`, `then`, `)` and the like. Add what is expected, or remove what stands in its way; look at the line before too, where the real slip often is.
- `PR0002` The module header has no module kind. Write one of exe, dll, lib, unit or mem after `module` (`module exe hello;`).
- `PR0003` The module's name differs from its file's name. Rename the module or the file so they match (the message shows the name the file asks for).
- `PR0004` A unit was given as the main module of a build. A unit builds nothing of its own: build the exe, dll or lib module that imports it.
- `PR0005` An `@` word that is no build directive. The message names the directive it is closest to, if there is one; the reference page lists them all.
- `PR0006` A directive's arguments do not fit its shape (the message shows what it takes). Write the arguments that directive expects.
- `PR0007` An `@message` severity that is none of hint, warn, error or fatal. Use one of those.
- `PR0008` A build directive stands outside the directive prologue, the directives right after the module header. Move it up, below the module header and above the imports.
- `PR0009` A string literal with no value: a bad escape sequence, or text that is not valid UTF-8 (the message says which). Fix the escape or the text.
- `PR0010` An import outside the module's one import clause. A module has one import clause, right after its directives: list every unit there.
- `PR0011` The imports form a cycle (the message shows it): units that import each other, directly or through others. Move the shared part into a unit both import, so the imports run one way only.
- `PR0012` An imported unit is not found: no file of its name in the importer's folder or in the module paths. Check the unit's name, or add its folder with `@addmodulepath`.
- `PR0013` An import names a module that is no unit (an exe, dll or lib module). Only units can be imported: move the shared code into a unit.
- `PR0014` A unit is imported twice in the import clause. Remove the second one.
- `PR0016` A module other than an exe has a `begin` body. Only an exe runs a body: end a unit, dll or lib with `end.` alone (an initialize section runs code at load).
- `PR0017` An exe module has no `begin` body. Add `begin ... end.` with the code the program runs.
- `PR0018` An initialize or finalize section given twice, or finalize before initialize. Keep one of each, initialize first.
- `PR0019` A test block stands before the module's `end.`. Test blocks follow the module: move it after `end.`.
- `PR0020` Something other than a test block follows the module's `end.`. Only test blocks may stand there: move the code inside the module, or remove it.
- `PR0021` Warning: a string literal holds an escape Adam does not know; the text is kept as written. Use a known escape, or double the backslash for a plain one.
- `PR0022` A path directive's value cannot be resolved to a folder or file (the message shows it). Check the path and the prefix it starts with.
- `PR0023` A unit gives a directive only the main module may give. Move it to the exe, dll or lib module of the build.
- `PR0024` `public` stands before something it cannot mark (another `public`, a body, a word). Put it right before a var, const or type block, a routine or a forward.
- `PR0026` A record, object, overlay, choices or set type written inside another type expression. Declare it in a type block (`type Name = ...;`) and use its name.
- `PR0032` A record's prefix words out of order or repeated. They come in this order, each once: the parent in parentheses, `packed`, then `align(...)`.
- `PR0033` `packed` or `align` written on an overlay or an object, which take neither. Remove the word; to lay out a value, use a record.
- `PR0034` A member this kind of type does not take (the message names it), or a word that member does not take. Remove it, or move it to a type that takes it.
- `PR0035` A choices type with no values. Name at least one value.
- `PR0038` Comparisons chained without `and` (`a < b < c`). Join them: `(a < b) and (b < c)`.
- `PR0039` A C operator form (`==` or `!=`). Adam compares with `=` and `<>`.
- `PR0041` A cast given more than one argument. A cast `T(X)` takes exactly one value.
- `PR0042` Code nested deeper than the parser allows (the message gives the limit). Split the deep part into routines or name its pieces with local variables.
- `PR0048` An expression statement whose operator is `=`: it compares, and the answer is dropped. To assign, write `:=`.
- `PR0052` A guard with neither an except nor a finally part. Add one, or remove the guard.
- `PR0053` A bare `set` with no range or element type. Name one: `set of 0..63`, `set of char`.
- `PR0054` A character literal with no value: empty, more than one character, or a bad escape (the message says which). Fix the literal; for text use a string.
- `PR0055` An `@linklibrary` or `external` library value that is no library name: it is a path, or holds a blank. Give the library's name only (`user32`), and its folder with `@addlibrarypath`.
- `PR0057` `public` before a block among a routine body's own declarations. A body's declarations are its own: `public` stands only at module level.
- `PR0058` A word (such as `virtual` or `hidden`) before an init, copy or done, which take none. Remove the word.
- `PR0059` An init or copy with a result type or `...`, or a done with parameters or a result. Inits and copies return nothing; a done takes no parameters: remove what the message names.
- `PR0060` An interface method or accessor with a body or `abstract`. An interface member is a heading only: remove the body or the word.
- `PR0061` A property written wrong: no read accessor, an accessor of another shape, an index passed by var, or an indexed property whose accessor is a field. Give it a read accessor (a field or a body), and bodies for an indexed one; pass its index by value or const.
- `PR0062` An operator a type cannot declare, or `...` on an operator. A type declares `+ - * / div mod = <> < <= > >= in hash`, with its operands only.
- `PR0063` An opener (a parenthesis, bracket, `begin` and the like) is never closed before the end of the file; the message points at it. Add its closer.
- `PR0064` Warning: a character literal holds an escape Adam does not know; the character is kept as written. Use a known escape.
- `PR0065` A path uses `$R:` (the project root), but this build has no project root: no project.toml is at or above the main module, or the main module is not its main. Build through the project, or use another path prefix.
- `PR0066` A source file cannot be read (the message names it). Check that it exists and that nothing else holds it locked.
- `PR0067` An external clause's `name "..."` is no symbol name: it is empty, or holds a blank or control character. Give the linker symbol exactly as the library exports it.
- `PR0068` A member of an external type has a body. The library holds the code: write the heading only.
- `PR0069` A type made external that is no object or interface type. Only those can come from another binary; declare other types in Adam.
- `PR0070` An external type's clause names a symbol (`name "..."`). The clause names the library only: each member binds its own symbol.
- `PR0071` A generic type made external. A generic type is never external: each instance is made where it is used.
- `PR0072` A word a static method does not take, such as `abstract`, `virtual` or `const`. A static method has no self, so it has no dispatch: remove the word.
- `PR0073` Hint: a `///` doc comment that documents nothing. A doc block goes directly above a declaration (a trailing `///` documents its own line's declaration): move it there, or make it a plain `//` comment.
- `PR0074` A `requires`, an `ensures` or an `invariant` on a declaration that takes none: a forward, an external routine or type, a copy or a done. Put it on the full routine, or on a func that calls the external one.
- `PR0075` An attribute (`@Range(Min: 0)`) with nothing after it that it can mark. Put it right before a type, a routine that has its body, a variable, a constant, a member or a choices value.
- `PR0076` Something `external web` cannot stand after or hold. The browser has the code: such a type is an `object(JSObject)` of method and property headings, or a `choices` type.
- `PR0077` `waits` on a method that is not the browser's. Remove the word: a call of an Adam routine returns when the routine is done.
- `PR0078` A choices value with a word in quotes, `Wide = "ultra-wide"`, in a type that is not the browser's. Give it a whole number, or write `external web;` after the type.

## SM

- `SM0001` A name is used inside its own declaration (`X: int32 = X + 1;`). A declaration cannot read itself: use another name or value.
- `SM0002` A name is used before its declaration. Declare it first, or give a forward declaration above the use.
- `SM0003` A type names itself inside its own declaration; a type is complete only after it. Write `forward type Name;` before it (a ptr to it can then be a field).
- `SM0004` A name declared twice in one scope, or two members of one type with one name (the message shows the first). Rename one; only methods share a name, as overloads.
- `SM0005` A module has no declaration of that name (`Unit.Name`). Check the spelling, or the unit that declares it.
- `SM0006` The name exists in the unit but is not public there. Mark it `public` in its unit, or use what the unit does make public.
- `SM0007` A dotted prefix that is no imported module: the unit is not imported, or a declaration of the same name hides it. Import the unit, or rename the declaration.
- `SM0008` A qualified type with more parts than Module.Type. A type is reached as `Module.Type`; its members follow as values, not as more type parts.
- `SM0009` A type has no member of that name. Check the spelling, or the type the value really has.
- `SM0010` A choices type has no value of that name. Check the spelling against the choices type's values.
- `SM0011` `self` or `parent` where there is no object: outside a method, init, copy, done or property accessor, or inside an operator (whose operands are its parameters). Use the routine's parameters there.
- `SM0012` `parent` in a method of a type that has no parent type. Remove it, or give the type a parent.
- `SM0013` A name in a type's place that is no type (a variable, routine or constant). Use a type name there.
- `SM0014` `->` on a module or a type. `->` follows a pointer; a module's or a type's names are reached with `.`.
- `SM0015` A choice value written bare. Write it with its type, `Color.Red` (the message shows the form).
- `SM0016` `parent` used as a value. It names an inherited member only: write `parent.Member`.
- `SM0017` A declared name starts with the prefix the compiler keeps for the symbols it makes. Name it otherwise.
- `SM0018` A member of the method's own type written bare. Write it through self: `self.Member`.
- `SM0019` A hidden member reached from outside its type's methods (or its descendants'). Use the type's public members, or reach it from one of its methods through self.
- `SM0021` A name declared nowhere in reach. Check the spelling, declare it, or import the unit that declares it.
- `SM0022` A string literal that cannot be written in the type it is used as (the message says why, for example a character that type cannot hold). Change the text or the type.
- `SM0023` A character literal that cannot be written in the type it is used as (the message says why). Change the character or the type.
- `SM0024` Two definitions give the linker one symbol (the message names both): two routines or variables whose link names are the same, or two that define one C symbol. Rename one, or keep a single definition of the C name.
- `SM0100` A directive given a value it does not take (the message lists the values it takes). Use one of those.
- `SM0101` A version directive (`@vimajor`, `@viminor`, `@vipatch`) past 65535. Use 0 to 65535.
- `SM0102` A directive that takes one value is given twice in one module (the message shows the first). Keep one.
- `SM0103` Warning: a directive this module kind or target does not use; it has no effect. Remove it, or move it to the module it is meant for.
- `SM0104` Warning: a version-info directive with no `@addverinfo on`, so it has no effect. Add `@addverinfo on;`, or remove the directive.
- `SM0108` An `@message` in the source: the text and the severity are the module's own. Read the text: it says what the module's author wants done.
- `SM0109` Warning: `@breakpoint` in the directive prologue, where it does nothing. Put it among statements, where the program should stop.
- `SM0110` `@unitTestMode` in a module that is no exe. Only an exe runs tests: put it in the exe module.
- `SM0111` A test with an empty name. Give each test a name.
- `SM0112` Two tests of one module with one name (the message shows the first). Rename one.
- `SM0113` Warning: a dll or lib module has tests, which never run: no program runs them. Move them to a test exe that imports the code.
- `SM0119` An `@addresdata` key that is empty or holds a control character. Give it a plain, non-empty key.
- `SM0120` An `@addresdata` key that starts with `adam/`, which the compiler keeps for its own keys. Choose another key.
- `SM0121` An `@addresdata` key added twice in one build (the message shows the first). Keep one, or rename the other.
- `SM0122` Warning: a literal resource key that no `@addresdata` of the build adds, so it is never found. Add it with `@addresdata`, or fix the key's spelling.
- `SM0123` A version-info or `@exeicon` directive names a constant of the wrong kind (the message says what it takes: an integer, or a string constant).
- `SM0124` A directive's constant holds a path with `$R:` (the project root), but this build has no project root: no project.toml is at or above the main module, or the main module is not its main. Build through the project, or use another path prefix.
- `SM0125` A directive's constant holds a path that resolves to no folder or file. Check the constant's value and its prefix.
- `SM0200` A value that does not convert implicitly to the type it is used as, or a constant that does not fit its type's range (the message shows the types, or the range). Write the explicit cast the message suggests, or use a value or a type that fits.
- `SM0202` A place that needs a constant holds an expression that is not one: a constant's value, a choices value, a match label, an array bound and the like. Use a literal, a declared constant, or an expression made of constants only.
- `SM0250` An operator that does not take its operand types (the message names them), or member access on a pointer without `^.` / `->`. Convert an operand, use the operator the types take, or write the form the message shows.
- `SM0251` A signed operand that the common type would make unsigned, changing a negative value. Write the cast the message shows to say it is meant.
- `SM0252` A record, overlay or object compared with no operator declared for it. Records and overlays are not comparable: compare their fields; an object compares only through an operator its type declares.
- `SM0253` `^` or `[i]` on the untyped `ptr`, which points at no type. Cast it to a typed pointer first (`ptr to T(P)`).
- `SM0254` The address of a value that is not stored (a call's result, a literal, an expression). Only a variable, a field, an element or a dereference has an address: store the value in a variable first.
- `SM0255` An assignment to something that cannot be assigned (a constant, a const parameter, a call's result). Assign to a variable or a field.
- `SM0256` A constant expression overflows its type when the compiler works it out. Use a wider type for its operands, or values whose result fits.
- `SM0257` An integer `div` or `mod` by a constant zero. Fix the divisor. (Float `/` by zero is allowed: it gives an infinity or a NaN, as IEEE 754 says.)
- `SM0258` A signed type's lowest value `div` or `mod` -1: the true quotient is one past the type's highest value, so the division overflows. Use a wider type, or keep that pair of values apart.
- `SM0259` A constant shift count outside 0 to the operand's bit width minus one (the message shows the range). Use a count in that range.
- `SM0260` A value that cannot be indexed. Only arrays, strings and the like take `[i]`; check the value's type.
- `SM0261` An index of the wrong type (the message shows the type wanted). Index with an integer, or a value of the array's index type.
- `SM0262` The address of a bitfield, taken with `addr of` or by passing it to a var parameter. A bitfield has no address: copy it into a variable first.
- `SM0263` A condition that is no bool (`if N then` with an integer N). Compare it: `if N <> 0 then`.
- `SM0264` A cast that does not take that value (the message names both types). Cast through a type both convert to, or convert the value another way.
- `SM0265` A pointer cast of a value it does not take. A pointer cast takes a pointer that keeps its const, or an integer of pointer width.
- `SM0266` A set literal element that is no ordinal value, or elements of two ordinal types. A set holds integers, chars, bools or choices of one type.
- `SM0267` A match label or set literal range whose low bound is above its high bound. Swap them, or fix the one that is wrong.
- `SM0268` `in` with a value that is not of the set's element type. Test a value of that type, or cast it.
- `SM0269` A type or a module used as a value. Use a value of the type, or one of the module's declarations.
- `SM0270` A field of a packed record bound by address (`addr of`, a var argument and the like); it may be misaligned there. Copy it into a variable, work on that, and write it back.
- `SM0271` `is` / `as` on a value that is no polymorphic object (one with a virtual method), nor a ptr to, own or ref of one. Only those carry the type facts the test reads.
- `SM0272` `is` / `as` names a type that is no object or interface type. Name one of those.
- `SM0273` `is` / `as` that can never hold: no object is of both types. Check the types, or remove the test.
- `SM0274` `is` / `as` that can never hold: the operand holds exactly its declared type, never a descendant. Only a var or const parameter, a deref, self, or a ptr, own or ref may hold a descendant.
- `SM0275` `is` / `as` on a weak reference. Test what it locks to: `lock(W)` (the message shows the form).
- `SM0276` A constant index outside a static array's bounds (the message shows them). Use an index in range.
- `SM0277` A type is larger than a type may be (the message gives the limit in bytes). Make it smaller, or hold the data in a dynamic array allocated at run time.
- `SM0300` A forward-declared type held by value before its full declaration, when its size is not known yet. Use `ptr to T` there, or move the full declaration above.
- `SM0301` An external variable given an initializer. Its value is the one its library gives it: remove the initializer.
- `SM0302` An external variable declared inside a routine. Declare it at module level.
- `SM0303` A forward type with no full declaration in its scope. Add the full declaration in the same type section scope, or remove the forward.
- `SM0304` A forward type after its full declaration, where it declares nothing (the message shows the full one). Remove the forward.
- `SM0305` A forward type completed by something that is no record, object, interface or overlay. Only those take a forward declaration.
- `SM0306` A forward declaration and its full declaration differ (one public and not the other, or another shape; the message says what). Make them say the same.
- `SM0307` A forward routine that no full declaration pairs with (the message may show the nearest one). Give the full routine the same name, parameters and result.
- `SM0308` A parent of the wrong kind: an object names a non-object (an interface goes after `implements`), or a record names a non-record. Name a parent of the same kind.
- `SM0309` A member reuses a name of its parent type or a type above it. Names are unique down the parent chain; only a method may reuse a parent method's name, and a property a parent property's. Rename the member.
- `SM0310` The `align` value is not a power of two. Use 1, 2, 4, 8 and so on, up to 8192.
- `SM0311` `align` below the type's natural alignment (the message shows it). `align` only raises alignment: to lower it, use `packed`.
- `SM0312` The `align` value is past 8192, the largest alignment. Use at most 8192.
- `SM0313` An overlay field is or holds a string or a dynamic array. An overlay's fields share their storage, which a managed value cannot: hold a `ptr` to the data instead.
- `SM0314` A bitfield (`f: T : N;`) of a type that takes no width. A bitfield is an integer, bool, char, wchar or choices field.
- `SM0315` A bitfield width outside 1 to its type's bit count (the message shows the range). Use a width in that range.
- `SM0316` A choices bitfield too narrow to hold every ordinal of its type as a signed value. Widen the bitfield.
- `SM0318` A set of an integer type. A set of integers names its range: `set of 0..255`.
- `SM0319` A set of wchar: its member count differs by target. Name the range instead (`set of 0..65535`).
- `SM0320` A set range whose bounds are of different families. Both bounds are integers, both chars, or both values of one choices type.
- `SM0321` A set with more than 65536 members (the message gives the count). Narrow its range.
- `SM0322` Array bounds of different families. Both bounds are integers, both chars, or both values of one choices type.
- `SM0323` Warning: an overloaded `clink` routine. C has one plain name per routine, so the overloads get C++ linkage instead. Give each overload its own name if C must call it, or mark it `cpplink` to say so.
- `SM0324` A routine, method or init declared again with the same parameter types (the message shows the first). Overloads differ by parameter types: change them, or rename one.
- `SM0325` A `clink` variadic routine with a body and no fixed parameter before `...`. C reads the extra arguments from the last fixed one: add a fixed parameter.
- `SM0326` An external clause's library is no const string. Write the library name as a string literal or a string constant.
- `SM0327` An external clause's library is no library name: it is a path, or holds a blank. Give the name only (`user32`), and its folder with `@addlibrarypath`.
- `SM0328` A range whose low bound is above its high bound. Swap them, or fix the one that is wrong.
- `SM0329` A set of a type that is no char, bool or choices type (an integer set names its range, `set of 0..255`). Use one of those as the element type.
- `SM0330` A variadic routine shares its name with another routine. A variadic routine does not overload: give it its own name.
- `SM0331` A packed record's field is or holds a string or a dynamic array, which cannot be packed. Move the field out of the packed record, or hold a `ptr` to the data.
- `SM0332` A method or property of a parent's virtual name, declared without `override`. To replace the parent's, write `override method` / `override property` (the message shows it); otherwise rename it.
- `SM0333` `override` where no type above has a virtual method of these parameter types (or a virtual property of that name). Check the name and parameters, or drop `override`.
- `SM0334` An override that differs from what it overrides: other parameters or result, or for a property another type, index or write. Match the overridden one.
- `SM0335` An override of a final method or property. A final member cannot be overridden: rename yours, or remove `final` above.
- `SM0336` `final` on what is not virtual or an override. `final` closes a virtual member: write `virtual final method` or `override final method` (or property).
- `SM0337` `abstract` on what is not virtual. An abstract method is virtual: write `virtual method` (an abstract accessor belongs to a `virtual property`).
- `SM0338` An abstract object (one with a method that has no body) or an interface held by value or created. Build a descendant that gives every body; reach an interface through var, const, `ptr to`, own or ref.
- `SM0339` A final object type named as a parent. No type may extend a final one: extend another type, or remove `final`.
- `SM0340` `parent.M()` of an abstract method, which has no body to call. Remove the call.
- `SM0341` A type declares `done` twice. An object has one done: merge them.
- `SM0342` An init or copy called by hand. Init runs when an object is built and copy when it is copied; only `parent.init(...)` and `self.F.init(...)` begin an init.
- `SM0343` A done called by hand. Done runs when the object ends: remove the call.
- `SM0344` `parent.init(...)` that is not the first statement of an init. Move it to the top.
- `SM0345` `self.F.init(...)` given twice, or out of the fields' declared order. Build each field once, in declaration order, right after `parent.init(...)`.
- `SM0346` A lead call's argument names self, parent or a local of the init. Those do not exist yet: the lead call's arguments run before the object is built. Use the init's parameters.
- `SM0347` A field or parent part whose type has no init without arguments, and no lead call builds it. Begin every init with `self.F.init(...)` or `parent.init(...)` as the message shows.
- `SM0348` A virtual method called through self in an init, a copy or a done, where a call does not dispatch. Call a plain method, or `parent.M()`.
- `SM0349` An object built without arguments when its type has no init without them. Build it with arguments: `T(...)`.
- `SM0350` Init arguments on a type that is no object. Only an object has an init: build other values with a literal or by assignment.
- `SM0351` No init of the object takes these arguments (or it declares none). Pass the arguments an init declares.
- `SM0352` The arguments fit more than one init. Convert them to the parameter types of the one you mean.
- `SM0353` A copy that takes other than one const parameter of its own type. Write `copy(const ASource: T)`.
- `SM0354` A type declares a second copy. One copy per type: merge them.
- `SM0355` A copy declared in a type whose parent cannot be copied. A descendant of a non-copyable type cannot be copied either: drop the copy.
- `SM0356` `parent.init(...)` in a copy. The parent part is copied by the parent's own copy: remove the call.
- `SM0357` A record or overlay field holds an object, or an `own` / `ref` / `weak` value. A record or overlay holds none: make the holder an object type, or keep that value outside it.
- `SM0358` `own`, `ref` or `weak` of a type that is no object. They hold objects only: hold other values directly, or through `ptr to`.
- `SM0359` `weak T(...)`: a weak builds nothing; it watches an object a ref holds. Build the object with `ref T(...)` and make the weak from it.
- `SM0360` A member read straight through a weak, whose object may be gone. Read it through `lock(W)`, which is nil then.
- `SM0361` `create` or `destroy` on an object. Objects are built and freed by what holds them: write `own T(...)` or `ref T(...)`, and let the owner free it.
- `SM0362` A name after `implements` that is no interface. `implements` names interfaces only; a parent object goes in parentheses.
- `SM0363` An interface named twice after `implements`. Name it once.
- `SM0364` The object does not implement a member of an interface it names. Declare that `virtual method` or `virtual property` with the interface's shape.
- `SM0365` A method or property that implements an interface member but is not virtual. Write `virtual method` / `virtual property`.
- `SM0366` A method or property meant to implement an interface member, with another shape (parameter modes, result, or a property's type, index or write). Match the interface.
- `SM0367` A hidden method or property that implements an interface member. An interface member is never hidden: remove `hidden`.
- `SM0368` An interface repeats a method its parent interface declares already. Remove the repeat.
- `SM0369` An embed of a type that is no record, overlay or object. An embed holds one of those, whose members its object reaches.
- `SM0370` A name reached through two embeds. Name the embed you mean (the message shows the form), or declare a virtual method that chooses one.
- `SM0371` A property accessor names something that is no field of its object. Name a field, or write the accessor with a body.
- `SM0372` A property whose bound field has another type than the property. A bound field has the property's type: change one, or write the accessor with a body.
- `SM0373` A property read that changes its object (an assignment, or a call of a method through self that may change it). A read changes nothing: move the change out.
- `SM0374` A property read in its own read, or assigned in its own write: it would recurse forever. Read or assign its field there.
- `SM0375` An assignment to a property that has no write: it is read-only. Assign the field or call a method that sets it.
- `SM0376` A property used as storage (`addr of` it and the like). A property is no storage: read it into a variable, or assign the property.
- `SM0377` An assignment to a property used as a value. Assigning a property is a statement: do it on its own line.
- `SM0378` An indexed property used without its index. Write `P[index]`.
- `SM0379` `default` on a property with no index, or a second default in a type. Only one indexed property is the default, the one `X[i]` means.
- `SM0380` An operator declared with the wrong number of operands (the message says how many it takes).
- `SM0381` An operator none of whose operands is the type that declares it. One operand is always the declaring type.
- `SM0382` A comparison or `in` operator that does not give bool, or `hash` that does not give uint64. Return the type the message names.
- `SM0383` An operator declared twice with the same operand types. Remove one.
- `SM0384` An operator operand passed var. Operators take their operands by value or const.
- `SM0386` `=` declared without `<>` (or `<>` without `=`) for the same operand types. Declare its pair.
- `SM0387` A const method that changes its object. Make it a plain method, or move the change out.
- `SM0388` A const method that calls a non-const method through self. Call only const methods there, or make this one plain.
- `SM0389` An override or interface implementation that does not keep the const of the method it continues. Match it: const where that one is const, plain where not.
- `SM0400` A call of a value that is no routine. Check the name: only a routine or a value of a routine type can be called.
- `SM0401` A call with the wrong number of arguments (the message gives both counts). Pass what the routine takes: with defaults, at least its parameters without one.
- `SM0402` No overload of the routine takes these arguments (the message shows their types). Convert an argument, or call the overload you mean with its parameter types.
- `SM0403` The arguments fit more than one overload, none better. Convert them to the parameter types of the one you mean. When one fits only by leaving its defaults out, the message names both lines: give the left-out argument.
- `SM0404` An argument that does not convert to its parameter, or does not fit it (the message names the argument). Convert it, as the message suggests, or pass a value that fits.
- `SM0405` A var parameter given something that is no variable of its type. Pass a variable of exactly that type.
- `SM0406` A call of a routine with no result used as a value. Call it as a statement.
- `SM0408` A statement intrinsic used as a value. Call it as a statement.
- `SM0409` An intrinsic given arguments it does not take (the message shows what it takes).
- `SM0410` `size` given a value. It takes a type: write `size(T)` with the value's type.
- `SM0411` A type passed to a routine that hides an intrinsic of the same name. Rename the routine, or pass it a value.
- `SM0412` A cast `T(...)` given other than one argument. A cast takes exactly one value.
- `SM0413` A record literal for a type that is no record. Use a record type, or build the value another way.
- `SM0414` A record literal names a field its type does not have. Check the field name.
- `SM0415` A record literal gives one field twice. Give it once.
- `SM0416` A record literal gives its fields out of their declared order. Give them in the order the record declares them.
- `SM0417` `varargs` outside a variadic routine. Only a routine with `...` has them.
- `SM0418` A `varargs` member other than `next` in a `clink` variadic. A C caller passes no types or count: make the routine `cpplink` to use the others.
- `SM0422` `varargs` as a type anywhere but a variadic routine's local set from `varargs.copy()`.
- `SM0423` An intrinsic named as a value. An intrinsic is called, never stored: wrap it in a routine to pass it around.
- `SM0425` A print argument with no print form: a record, object or overlay, an overload set or a method. Print its fields or a value made from it.
- `SM0426` A method that may change its object, called on a const object. Pass the object var, or make the method const if it changes nothing.
- `SM0427` A value that cannot be copied, passed or assigned by value (an own, or an object with a done and no copy). Move it from a call or construction, pass it var or const, or give its type a copy.
- `SM0428` A polymorphic object passed by value where it would be cut down to its parent part. Pass it var or const, or through a pointer.
- `SM0429` A polymorphic object assigned whole where it may be a descendant: only its parent part would change. Assign through a method, or work on the exact type.
- `SM0430` No operator declared for these operand types takes them. Declare one, or convert the operands.
- `SM0431` Several declared operators take the operands alike. Give the operands their exact parameter types.
- `SM0432` A method named as a value where no closure of its shape binds it, or whose object does not live in a ref block. Bind it through a ref or own (or self in a ref object's method) into a `ref func` of its shape.
- `SM0433` `ProjectPassword()` outside a project build. It exists only in the main module of a project.toml and the units it imports: build through the project.
- `SM0434` `varargs.clist()` in a `cpplink` variadic, whose arguments are a typed pack, not a C va_list. Use it in a `clink` variadic.
- `SM0435` A `var` parameter given a default. A var parameter binds to the caller's own variable, so every call names one: drop the default, or make the parameter a value.
- `SM0436` A parameter with no default after one that has a default. Defaults are trailing: a call leaves out arguments from the end only, so every parameter after the first default has one too.
- `SM0437` A default on a parameter of a routine that takes `...`. A call's extra arguments follow the fixed ones, so none of them may be left out.
- `SM0438` A default where no call can use it: a routine type's, a closure type's, a func literal's or an operator's parameter. A call through a routine value passes every argument; defaults belong to a routine's, a method's or an init's own declaration. Also an overriding method that declares a default: it keeps the defaults of the method it overrides.
- `SM0500` A print or `FormatStr` format that is no string (an integer, a wstring, a C string). The format is a string: convert it, or pass it as an argument of a string format.
- `SM0502` A format string that does not fit its arguments: each `{}` takes the next argument, and its format spec must suit that argument's type. Match the holes to the arguments.
- `SM0600` A for loop whose iterator is no variable. Name a variable there.
- `SM0601` A for iterator that is no integer, char, wchar or choices value. Use one of those (`for .. in` walks other things).
- `SM0602` The for iterator is written inside its loop. The loop owns it: use another variable, or a while loop.
- `SM0603` A match subject that is no integer, char, wchar, choices, string or wstring value. Match on one of those.
- `SM0604` A match label outside the subject's range, so it never matches. Remove or fix it.
- `SM0605` A match label repeats a value an earlier label has (the message shows it). Remove the repeat.
- `SM0606` Warning: a match on a choices value with no else misses values (the message lists them). Add labels for them, or an else.
- `SM0607` `leave` outside a loop or match. It leaves the innermost loop or match: use it there, or `return` to leave the routine.
- `SM0608` `skip` outside a loop. It goes to the next pass of the innermost loop: use it inside one.
- `SM0609` `leave`, `skip` or `return` out of a finally part. A finally part runs to its end: move the jump out of it.
- `SM0610` A `return` with no value in a routine that returns one. Return a value of the result type.
- `SM0611` A `return` with a value in a routine that returns none. Drop the value, or give the routine a result type.
- `SM0612` A routine with a result can reach its end without a `return`. Return a value on every path, or end the path with a raise.
- `SM0613` A statement with no effect: its value is computed and dropped. Assign it, use it, or remove it.
- `SM0615` `exccode()` or `excmsg()` outside an except body. They read the exception being handled: call them inside the except part.
- `SM0620` `lock` or `trylock` on something that is no mutex variable, field or element. Lock the mutex itself.
- `SM0621` A value holding a mutex copied, assigned, initialized or passed by value. A mutex stays where it is: pass its holder var or const, or through a pointer.
- `SM0622` Warning: an unreachable statement. The one before it ends the path (return, raise, leave, skip, a noreturn call or an endless loop), so it never runs: remove it or move it above.
- `SM0623` A noreturn routine whose body can reach its end. End every path with a raise, Halt, an endless loop or another noreturn call.
- `SM0624` A `return` in a noreturn routine, which never returns to its caller. Remove it, or drop `noreturn`.
- `SM0625` A file directive (`@exeicon`, `@copydll`) names a file of another kind (the message names the kind it takes). Point it at a file of that kind.
- `SM0626` A path directive names a file or folder that does not exist. Check the path and its prefix.
- `SM0627` A range label in a match on a string. A string match takes one string per label: list them.
- `SM0628` Warning: a dll or lib module writes `ExitCode`, but the exit code is its host program's, which the write may not reach. Report the result another way.
- `SM0700` A threadstatic variable that is external, given an initializer it cannot take, or of an object type. Each thread starts with its own copy of a constant value: hold objects elsewhere.
- `SM0701` `async` of something that is no routine call. Write `async F(...)`.
- `SM0702` `async` of a call passing a var parameter: the caller's variable may be gone before the call ends. Pass a value, or keep the data in a module variable or a ref object.
- `SM0703` `await` of something that is no task. Await the task an `async` gave.
- `SM0704` `await` of a task with no result, used as a value. Await it as a statement.
- `SM0705` An array literal with another element count than its static array (the message gives both). Give one element per slot.
- `SM0706` An array literal element written as a range `a..b`. Each element is one value: list them.
- `SM0707` A set literal with a comma before its `]`. Remove the trailing comma.
- `SM0708` `async` of a method call on an object the task may outlive. Call it through a ptr or a ref that keeps the object alive.
- `SM0709` `return` inside a for parallel's body. A worker cannot leave the routine: `leave` stops the loop.
- `SM0710` `workerindex()` or `workercount()` outside a for parallel's body, where they are not known. Use them inside the body.
- `SM0711` A for parallel's body reads its routine's varargs. Copy what it needs into locals before the loop.
- `SM0712` A for parallel's bounds or worker count read its own iterator. Compute them from other values.
- `SM0713` `return` inside an async block (its task ends at the block's end) or a for parallel's body. End the block normally, or `leave` the loop.
- `SM0714` An async block writes a variable or parameter of its routine. The block works on its own copy, taken at the `async`: return the result from the task instead.
- `SM0715` An async block or a for parallel's body reads its routine's varargs. Copy what it needs into locals first.
- `SM0716` `self` or `parent` inside an async block: the object may be gone before the task runs. Copy the values it needs into locals, or hold the object through a ref.
- `SM0717` `return`, `leave` or `skip` out of a defer statement. A deferred statement runs to its end: move the jump out.
- `SM0718` A declaration as a defer statement's statement. `defer` defers a statement, never a declaration.
- `SM0719` `yield` outside a generator's own body (a routine whose result is a sequence), or inside an async block or a for parallel's body there. Yield from the generator's body.
- `SM0720` A `return` with a value in a generator. `yield` hands out its values; `return` only ends it.
- `SM0721` A generator with a var parameter or varargs. Its body runs after the call has returned: pass values instead.
- `SM0722` `for .. in` over something it does not walk. It walks a sequence, an array, a string, a wstring or a set.
- `SM0723` A `for .. in` variable not of the element type. Declare it with the elements' type (the message shows it).
- `SM0724` `yield from` over something it does not walk. It walks a sequence, an array, a string, a wstring or a set.
- `SM0725` `yield from` whose elements do not convert to the generator's element type. Convert them in a `for .. in` with `yield`, or yield matching elements.
- `SM0726` A flexible array member whose low bound is not 0. Write `array[0..] of T`.
- `SM0727` A flexible array member whose elements are or hold a string, dynamic array, object or owner. Its elements are plain data only.
- `SM0728` `array[0..] of T` has no size, so only a record's last field or an external variable has that type. Give the array a high bound, or make it the last field.
- `SM0729` A record that ends in a flexible array member used as a field or an array element. It has no fixed size: reach it through a `ptr` instead.
- `SM0730` A flexible array member or an external array of no size used other than by index. Index it (`A[i]`), or take where it starts with `addr of` (the message shows the form).
- `SM0731` An unnamed field with no bitfield width. An unnamed field is padding: give it a width (`_: T : N;`; a width of 0 ends the open storage unit).
- `SM0732` `packed(N)` with an N other than 1, 2, 4, 8 or 16 (it caps field alignment, as C's `#pragma pack` does). Use one of those values.
- `SM0733` A generic routine or method made `clink` or `external`. Each instance is its own `cpplink` routine: drop the word, or write a plain routine that calls one instance.
- `SM0734` A generic method made virtual, override or abstract. A virtual slot holds one method and a generic method is one per instance: make it plain.
- `SM0735` Type arguments that do not match the generic's parameters: the type is not generic, or the count differs. Give as many as it declares.
- `SM0736` Generic instances nest past the depth limit, each needing a bigger one (the message shows the chain). Break the self-growing use.
- `SM0737` Hint: points at the use that made the instance in which the error above happened. Fix the error there, or the type arguments given here.
- `SM0738` A generic call whose arguments fix no type for one of its type parameters. Name the type arguments: `F<int32>(...)`.
- `SM0739` Two arguments give one type parameter two types. Name the type arguments, or convert an argument.
- `SM0740` A routine type fits more than one generic of that name. Wrap the one meant in a routine of that type.
- `SM0741` `hash(X)` of a type with no hash. Declare `operator hash` on the type (one operand of the type, giving uint64), or hash a value `=` compares by content.
- `SM0742` An external type declared below module level. Declare it at module level.
- `SM0743` An external type that names no library. Write the library whose build has it: `external "name";`.
- `SM0744` An external type whose parent is not an external type of the same library. A library's types extend only that library's types.
- `SM0745` `self` or `parent` in a static method, which has no object. Pass the object as a parameter, or make the method plain.
- `SM0746` An instance member named through its type's name. Reach it through a value of the type; only a static method is called through the type.
- `SM0747` A static method called through a value. Call it through its type: `T.M(..)`.
- `SM0748` An extend of a type that is no record, object, overlay or choices type. Only those can be extended.
- `SM0749` A member an extend does not take: a field, init, copy, done, a default property, a virtual word or a hidden member. An extend adds methods, properties and operators only.
- `SM0750` An extend adds a name its target type has already. Rename the added member.
- `SM0751` Two extends visible here add one name to a type (the message names both). Keep one, or rename one of them.
- `SM0752` An extend names one type parameter twice. Rename one.
- `SM0753` A generic extend made external. Each instance is made where it is used, so a generic extend is never external.
- `SM0754` A closure type with a linkage word or `...`, or a func literal with `...`. A closure is called the Adam way only: use a plain `func` type for a C callback.
- `SM0755` A func literal that captures a var parameter, or a self that is no ref object's: the place may be gone when the closure runs. Copy the value into a local first, or make the object a ref object.
- `SM0756` A func literal reads its routine's varargs. Copy what it needs into locals first.
- `SM0757` A capturing func literal given to a plain `func` slot, which takes no captures. Give the slot a `ref func` type, or capture nothing.
- `SM0758` A ref object held as a value. It lives only as `ref`, `own` or `weak`: build it with `ref T(...)`.
- `SM0759` A string stored into a C string field where nothing can keep it alive. Store it in a field of a local or module variable, or keep the text in a `CString`.
- `SM0760` A value whose C string fields borrow strings, copied or returned where the borrowed text would not stay alive. Copy it into a local or module variable, or keep the texts in `CString` objects.
- `SM0761` A set cast to or from an integer where a member's value is no bit number (the message gives the range). Every member's value must be a bit of the integer.
- `SM0762` A method that returns `self` with a return other than `return self;`. That is its only return.
- `SM0763` An override that does not return `self` exactly as the method it overrides does. Match it.
- `SM0764` `self` as a type anywhere but an object method's return type. Name the type there.
- `SM0765` A managed value (other than a string, which goes as its C text) passed to a C variadic's `...`. C reads plain values: pass a plain value or a pointer.
- `SM0766` `varargs.next(T)` in a `clink` variadic with a T C cannot pass. A C caller passes plain values: read a C string as `next(ptr to const char)`.
- `SM0767` A C callback thunk (`CCallback<T>`) over a type that is no plain func type: a closure, a method or a variadic. Use a plain func type.
- `SM0768` A C callback thunk over a func type with more parameters than a thunk takes (the message gives the limit).
- `SM0769` A literal parameter anywhere but a func or method declaration's own parameter (for example in a func type). Make it a plain parameter there.
- `SM0770` A literal parameter given an argument that is no constant (nor the calling func's own literal parameter). Pass a constant.
- `SM0771` `sourcehash()` in a unit. It exists only in a program's main module.
- `SM0772` A match on a choices value ends its routine's path but leaves values uncovered, so the routine can reach its end through them. Cover them, add an else, or return after the match.
- `SM0773` A bracket literal where nothing gives it a type (a print argument, `len([])`). Put it where an array or a set type is wanted: a typed variable, a parameter, a `for .. in`, or `len` or an index (`["a", "b"][I]`) with at least one element.
- `SM0774` `inline;` on an external routine. An inline routine's body is copied into its calls, so it needs one of its own: drop `inline`, or give it a body.
- `SM0775` `inline;` on a variadic routine (`...`). Its varargs are read from a frame of its own, which an inline routine never has: drop `inline`, or take an array.
- `SM0776` An inline routine named as a value (stored or passed). It is copied into its calls and has no address: call it, or wrap the call in a routine that is not inline.
- `SM0777` An inline routine that reaches itself through calls of inline routines (itself, or another inline routine calling back). Its copies would never end: make one routine of the chain not inline.
- `SM0778` `inline;` on a generator (a routine whose result is a sequence). Its body runs as a coroutine in a frame of its own: drop `inline`.
- `SM0779` `external mem` in a module that shares nothing with mem modules: a plain exe, lib or dll. Declare it in a unit (the shared header both sides import), a mem module, or an exe, lib or dll that imports Adam.Embed.
- `SM0780` `external mem` on a type or an extend. It marks a routine or a variable the host shares with its mem modules; a type is shared by declaring it in the shared unit.
- `SM0781` `external mem entry` on a variable. An entry is a routine the host calls and a mem module implements; a variable is shared with plain `external mem`.
- `SM0782` A mem module's public routine has the name of an `external mem entry` routine its imports declare, with another heading. Give it the entry's heading (linkage, parameters and their modes, return type), or another name.
- `SM0783` An `external mem entry` routine named as a value (stored or passed). Its code is the held mem module's, which a Swap replaces and a release takes away, so it has no address to keep: call it, or wrap the call in a routine of the host's.
- `SM0784` `keep;` on a variable that is not a `module mem`'s own module variable (in a unit, a routine's locals, a threadstatic block, an exe, a dll or a lib). Only a mem module's own state is handed to the next module at a swap: move the variable there.
- `SM0785` `keep;` on a variable with an external clause. Its value is the host's or a library's, never the module's to hand on: drop `keep;`.
- `SM0786` `@exportunit` in a module that is no dll or lib: only a dll or a lib exports what a unit it imports declares. Build the module as a dll or a lib, or drop the directive.
- `SM0787` `@exportunit` naming a unit the module does not import. Import the unit in the same module, or fix the name (the unit's full dotted name, as the import spells it).
- `SM0788` `: auto` on a routine or method that is not generic. Only a generic's instances take their result type from their first `return` value: declare the result type, or make the routine generic.
- `SM0789` A generic instance whose result is `auto` but whose body has no `return` giving a value, so it has no type to take. Return a value, or declare the result type.
- `SM0790` The first `return` of an `auto` routine gives `nil`, which has no type of its own. Cast it (`ptr to Node(nil)`), or declare the result type.
- `SM0791` A call needs the result of an `auto` instance while that instance's own body is still being checked (it calls itself, or calls a routine that calls back into it), before a `return` has given its type. Declare the result type.
- `SM0792` `offset` given no field path rooted at a type: it reads `offset(T.field)`, T a record type (a value or a bare type is no field of one). Write the type, a dot and the field.
- `SM0793` A step of an `offset` path reaches into what holds no such part: '.' into a type that is no record or overlay, '[ ]' into a field that is no static array (a dynamic array's elements are not in the record). Reach only into the record's own bytes.
- `SM0794` `offset` of a bitfield: a bitfield starts inside a byte and has no byte offset.
- `SM0795` A `requires`, `ensures` or `invariant` that changes something. A contract only reads: a release build leaves it out, so the program must run the same without it.
- `SM0796` `old(X)` whose X holds another `old` or the `result`. Take each value on entry by an `old` of its own.
- `SM0797` `result` in the `ensures` of a routine that returns nothing.
- `SM0798` A `requires` on an override, or on a method that fulfils an interface's. It keeps the contracts of the method it overrides or fulfils: one more demand would break code written for the ancestor or the interface.
- `SM0799` An `ensures` on a routine that never returns a finished value: a noreturn routine or a generator.
- `SM0800` `old(X)` of a value that cannot be copied: the value on entry could not be kept.
- `SM0801` A call that breaks a `requires` whatever happens before it: the values it passes are known, or known well enough, and the routine never takes them. Pass a value it takes, or test the value before the call.
- `SM0802` A routine that breaks its own `ensures` at every return: it can never do what it promises. Mend the body, or the promise.
- `SM0803` A `::` question with no answer: a word that asks nothing, or one this type or name has no answer to (the fields of a number, the offset of a method). The message says which.
- `SM0804` A `::` list (fields, methods, values, params) used as a value, or something that is no list walked as one. Walk a list with `for F in X::fields do`, count it with `.count`, or take one entry with a constant in `[...]`.
- `SM0805` A loop over a `::` list the compiler cannot write out: the place it walks holds a call, or its body gives another thing the loop's own name.
- `SM0806` `X.(F)` where F names no member, or a member of another type than X's.
- `SM0807` A hint beside an error in a loop over a `::` list: the member whose pass it is in.
- `SM0808` A `meta func` called from the program's own code, or written `external`. It runs in the compiler alone: write `meta(F(..))` where its value goes, or drop the word `meta` when the program should call it too.
- `SM0809` Code run in the compiler (`meta(..)`, a `meta func`) does something only a running program can: reads one of the program's variables, reaches through a pointer, calls an external routine, writes to the console. Give the value as an argument, or do it when the program runs.
- `SM0810` A `raise` in code run by `meta(..)` that nothing caught: the message is the raise's own.
- `SM0811` A hint beside an error in code the compiler ran: the `meta(..)` that led there, or the line that raised.
- `SM0812` Code run in the compiler took more steps, deeper calls or more memory than it may: it most likely never ends. Mend the loop or the recursion, or do the work when the program runs.
- `SM0813` `meta(E)` of a value the program cannot be given: a pointer, a dynamic array, an object. Give a number, a string, a bool, a char, a choices value, or a static array or record of them.
- `SM0814` A `meta(..)` whose code needs the very value it works out: a routine that holds it, a constant it gives.
- `SM0815` A `meta for` over something the compiler cannot go through. Give it a `::` list, an array, a set, a string or a `[..]` of constants; an entry that is an array or a record needs a const of its own type to stand in.
- `SM0816` A `meta if`, a `meta for` or a `meta` block among declarations or members runs a routine that is written, or finished, further down. Move that routine above it.
- `SM0817` One unit of a wstring (`W[I]`) used by address, `addr of` or a var parameter, on a target whose wchar is wider than the 16 bits a wstring's unit has (Linux). Copy it into a wchar variable, use that, and assign it back.
- `SM0818` A piece of code that cannot be put in: a variable no quote was given to, or a name `ident(..)` was asked for that is not one plain name. Give the variable a quote on every path, or mend the text.
- `SM0819` A piece of code where it cannot stand: statements spliced where a value goes, a value where a type goes, a quote or a code type in the program's own code. The message says what fits there.
- `SM0820` A name in a piece of code that means nothing where it is used: a variable of the code that makes the piece (put its value in with `splice(..)`), or a local of a routine the piece was not put in.
- `SM0821` An attribute (`@Name`) whose name is no record type. An attribute is a value of a record type: declare one (`Hidden = record end;`) and mark with it.
- `SM0822` Two attributes of one type on one declaration. Keep one; put what the second says into another field of its record.
- `SM0823` `X::dynamic` where the object may be a descendant of X's type and that type has no virtual method: such an object does not carry its real type. Give the type a virtual method, or ask `::runtime` for the type X is declared as.
- `SM0824` A value given to `print`, `println`, `eprint`, `eprintln` or `FormatStr` that nothing in the format prints. Write a `{}` where it goes (`%d` and its like are plain text in Adam), or take the value out.
- `SM0825` A character past U+FFFF assigned to one unit of a wstring (`W[I] := ..`) on a target whose wchar holds one (Linux). A wstring is UTF-16: such a character takes two units, so add it to the text with `+` instead.
- `SM0826` `async` or `for parallel` in a program for a target that runs one thread (every wasm64 target): it is never run in turn without a word. Use a plain call or a plain `for`; a generator (`yield`) does a long piece of work a step at a time.
- `SM0827` An `external web` type is not made from JSObject. What the browser has is a JSObject in the program: write `Storage = object(JSObject)`, or name another `external web` type there.

## ST

- `ST0001` `adam stats` was given a path with nothing there, or one that cannot be read. Check its spelling, and that you may read it.
- `ST0002` `adam stats` was given a link (or a pipe or device). Links are never followed: name the folder or file it leads to.
- `ST0003` `adam stats` was given a file that is no `.adam` source. Name a folder or an `.adam` file.
- `ST0004` A folder below the one given cannot be read, so its files are in no number. Check that you may read it, or leave it out with `--exclude`.
- `ST0005` A source file cannot be read, so it is in no number. Check that you may read it.
- `ST0006` The template the report is filled into cannot be read or used; the message gives its file, line and column. Correct it, or leave `--template` out.

## WG

- `WG0001` A file adam writes WebAssembly programs with is missing from its folder (the message names it). Install adam again.
- `WG0002` The page beside the main module (\<main module>.html) does not name the program's script. Put `<script type="module" src="{{SCRIPT}}"></script>` in it; howto.html in adam's res/wasm/page explains each part.

## WI

- `WI0001` The file an `external` names is in none of the library folders. Name its folder with `@addlibrarypath`, or fix the name: "x" means x.wasm, a JavaScript file is "x.js".
- `WI0002` The file has no routine of that name. Export it there (`export function ..`), or give the file's own name for it with `name "..."`.
- `WI0003` A JavaScript file imports a web address or a package. Put the code beside your file and import it by its path ("./..."); a bundler makes one file of a package.
- `WI0004` A file that a JavaScript file imports does not exist.
- `WI0005` The library is a finished WebAssembly module with a memory of its own, so an address in the program means nothing to it: only numbers pass. Build it as a linkable object (clang -c) to share the program's memory.
- `WI0006` The finished WebAssembly module needs something from whoever loads it, and a program gives it nothing. Build it as a linkable object, or load it from a JavaScript file.
- `WI0007` The routine is declared with one type and the module has it with another. Make the declaration match.
- `WI0008` The library is a dll made by adam, and a file its build wrote beside it is gone. Copy a dll with all of them: `<name>.wasm`, `<name>.shared.wasm`, `<name>.shared.js` and what is in `lib/<name>`.

## WL

- `WL0001` A symbol is used but nothing defines it. Link the library that defines it, or fix the name.
- `WL0002` Two objects define the same symbol. Keep one definition, or rename one.
- `WL0003` A routine is declared with one type and defined with another: WebAssembly checks the type of every call. Make the declaration match the routine.
- `WL0004` An object holds something adam does not link (the message names it). Build it for 64-bit WebAssembly, without the option that makes that form.
- `WL0005` The program's data does not fit in the 16 GB of memory a WebAssembly program can have.

## WP

- `WP0001` A Web IDL file that cannot be read. Check its path.
- `WP0002` A Web IDL file says something that is no Web IDL (the message says what is expected there). Fix the file.
- `WP0003` A name two Web IDL definitions give (the message says where the other is). A second one that adds to the first begins with `partial`.
- `WP0004` A key of a Web IDL import spec's `[renames]` or `[prefixes]` is no definition's name (`Event`). A member has no other name than the browser's. Fix the key.
- `WP0005` A Web IDL file the import spec names is not there: a name alone is one of the files beside adam (`res/webimport/idl`), a file of your own is a path ending in `.idl`.

## WR

- `WR0001` A WebAssembly file is damaged, or is no WebAssembly module (the message says how). Build or copy it again.

## WT

- `WT0001` Warning: something the browser has that the unit does not bind (the message gives the reason). Reach it by its name through JSObject's `Get`, `Set` and `Call`.
- `WT0002` The import spec's `interfaces` or `[uses]` name nothing the Web IDL files have. Check the spelling.
- `WT0003` Two definitions would get one Adam name. Rename one of them in the spec.
- `WT0004` The unit cannot be written. Check that the output folder can be written.

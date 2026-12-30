<!-- Written for Adam 0.7.0. Generated: an edit here is lost at the next release. -->

# Examples

Each program builds and runs as it stands on x86_64-windows-gnu and x86_64-linux-gnu, with nothing
but Adam installed. The comment at the top of a file says what it shows, and `EXPECT:` lists the
exact output of an optimized build (`-opt fast`); a debug build adds a `[Heap]` line at the end.

A build writes into the folder `output` under the folder you run it in: delete it when you are done.

The Adam folder has many more: `res/examples/language` shows the language subject by subject,
`res/examples/std` the library.

| Program | Run it, in this folder | It shows | Ends with |
| --- | --- | --- | --- |
| `agent_square.adam` | `adam build agent_square.adam -opt fast -r` | a whole program to start from: a routine, a variable, a call and a line of output. | exit code 0 |
| `Temperature.adam` | a unit, built with its program | a unit other programs import: `public` makes a routine visible to them, a routine without it stays the unit's own. | |
| `temperature_show.adam` | `adam build temperature_show.adam -opt fast -r` | a program that imports a unit of its own: the file Temperature.adam beside it is found by its name. | exit code 0 |
| `temperature_tests.adam` | `adam build temperature_tests.adam -opt fast -r` | the tests of a unit, in a program of their own: @unitTestMode on runs the test blocks after `end.` in place of the body, and the exit code is the number of tests that failed. | exit code 0 |
| `files_text.adam` | `adam build files_text.adam -opt fast -r` | a text file written, read back and deleted, and a file that is not there: each routine answers false on a failure, nothing is raised. | exit code 0 |
| `files_folders.adam` | `adam build files_folders.adam -opt fast -r` | folders and paths: a folder made with its parents, the files in it listed and picked by extension, a path taken apart, and the folder removed. | exit code 0 |
| `text_work.adam` | `adam build text_work.adam -opt fast -r` | everyday work on text with System.SysUtils: trim, split, join, find, cut, replace, change case, and numbers to and from text. A position counts from 0, and a text not found is -1. | exit code 0 |
| `settings_read.adam` | `adam build settings_read.adam -opt fast -r` | values read from TOML and from JSON text, a missing one met without an error. ParseFile and LoadFromFile read the same from a file. | exit code 0 |
| `process_time.adam` | `adam build process_time.adam -opt fast -r` | a program run from a program, its output taken as text and its exit code read, and the time that took. It runs itself, so it needs nothing else installed. | exit code 0 |
| `stdlib_collections.adam` | `adam build stdlib_collections.adam -opt fast -r` | System.Collections from the standard library: a List of words counted into a Map, then the list sorted in place. | exit code 0 |
| `stdlib_dates.adam` | `adam build stdlib_dates.adam -opt fast -r` | dates and times with System.DateTime: a day made, moved on and written, a text read, and the time between two moments. | exit code 0 |
| `stdlib_regex.adam` | `adam build stdlib_regex.adam -opt fast -r` | text searched, taken apart and changed with System.Regex, and a pattern that cannot be read. | exit code 0 |
| `objects_move.adam` | `adam build objects_move.adam -opt fast -r` | an own handed on with move: into a field, into a List that owns its items, and out of it again; what gave it is nil. | exit code 0 |
| `objects_lifetime.adam` | `adam build objects_lifetime.adam -opt fast -r` | an object's init and done, a read-only property, an interface it implements, and an own that holds an object on the heap. | exit code 0 |
| `lifetime_cycle.adam` | `adam build lifetime_cycle.adam -opt fast -r` | two objects that hold each other never end: a `ref` both ways keeps both alive. The one that only looks back holds a `weak`, and both end with their owner. | exit code 0 |
| `readme_first_look.adam` | `adam build readme_first_look.adam -opt fast -r` | the README's first look: a task computes a square on a thread of its own while a for parallel loop adds 1 to 100 across the processors with atomicadd, then await gives the task's result. | exit code 0 |
| `external_c.adam` | `adam build external_c.adam -opt fast -r` | a C function called straight from Adam: its declaration is the whole binding, linked from the target's C library. | exit code 0 |
| `vendor_zlib.adam` | `adam build vendor_zlib.adam -opt fast -r` | System.Zlib.Ext, the Adam API over the vendored zlib: 1000 bytes packed as gzip and unpacked again, with zlib linked into the program from res/libs/vendor on both targets. | exit code 0 |
| `diagnostics_link.adam` | `adam build diagnostics_link.adam` | a C function that no linked library holds: the program is right Adam, so `adam check` accepts it, and the build stops at the declaration that needs the function. | adam exit code 1, no program |
| `exe_basic/` | `adam build exe_basic -opt fast -r` | the main module of an exe project made of three modules. | exit code 0 |

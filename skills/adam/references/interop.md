<!-- Written for Adam 0.7.0. Generated: an edit here is lost at the next release. -->

# Calling C and binding libraries

## One C function

Its declaration is the whole binding: `external_c.adam` (below)

`external_c.adam`: a C function called straight from Adam: its declaration is the whole binding, linked from the target's C library.

```adam
module exe external_c;

// C's abs, declared with C linkage
func clink abs(const AValue: int32): int32; external "c";

begin
  println("{}", abs(-42));
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
42
```

- `clink` gives a routine C's plain name; `cpplink` gives it a C++ one, needed for overloads.
- `external "c"` is the target's C library. `external "user32"` or `external "libm.so.6"` names another.
- `external "c" name "strlen"` binds a C name to an Adam name of your own.
- `external;` alone means that something else you link holds it.

| C | Adam |
| --- | --- |
| `int`, `unsigned` | `int32`, `uint32` |
| `long`, `unsigned long` | `clong`, `culong` (their size differs between Windows and Linux) |
| `long long`, `size_t` | `int64`, `uint64` |
| `float`, `double`, `char` | `float32`, `float64`, `char` |
| `const char *` | `ptr to const char`; pass a `string` as it is |
| `void *`, `T *` | `ptr`, `ptr to T`; `addr of X` gives one |
| `struct`, `union` | `record`, `overlay` |
| a function pointer | a `func` type; name the routine: `external_callback.adam` (below) |

`external_callback.adam`: an Adam routine handed to C as a function pointer: C's qsort sorts an Adam array through an Adam comparator. The library holding qsort differs by target, so the declaration is chosen with @ifdef.

```adam
module exe external_callback;

type
  // the comparator qsort calls, a plain func type
  Compare = func(const AA: ptr to const int32; const AB: ptr to const int32): int32;

@ifdef TARGET_X86_64_WINDOWS_GNU
func clink qsort(const ABase: ptr; const ACount: uint64; const ASize: uint64;
  const ACompare: Compare); external "ucrtbase";
@else
func clink qsort(const ABase: ptr; const ACount: uint64; const ASize: uint64;
  const ACompare: Compare); external "c";
@endif

// rising order: negative, zero or positive, as C expects
func Rising(const AA: ptr to const int32; const AB: ptr to const int32): int32;
begin
  return AA^ - AB^;
end;

var
  LItems: array[0..4] of int32;

begin
  LItems[0] := 5;
  LItems[1] := 2;
  LItems[2] := 8;
  LItems[3] := 1;
  LItems[4] := 3;
  qsort(addr of LItems, 5, 4, Rising);
  println("{} {} {} {} {}", LItems[0], LItems[1], LItems[2], LItems[3], LItems[4]);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
1 2 3 5 8
```

Text from C becomes a string with `StringFromC` of `System.SysUtils`. A pointer into an Adam string
is good only while that string lives and does not change.

## A whole library

Do not write a large binding by hand. `adam cimport` reads the C headers and writes the unit:

1. Copy `res/cimport/howto.C.cimport.toml` from Adam's folder. It explains every setting.
2. Name the header, the unit, the library and its include folders.
3. `adam cimport mylib.cimport.toml` writes `MyLib.C.adam`. A warning CI0001 names what C has and
   Adam cannot say; nothing is dropped silently.
4. Import `MyLib.C` and call the C names as they are.

First look whether it is there already: the standard library and the packages hold many, see
[stdlib.md](stdlib.md) and [projects.md](projects.md). A unit written by cimport is never edited: change its `.cimport.toml` and run it again.

## What a browser has

Only in a program for the browser (`-t wasm64-none-js`, see [projects.md](projects.md)). C libraries
and an operating system's units are not there, and a native program cannot import these.

- The library has the browser's own API as units under its own names: `System.Web.DOM`,
  `System.Web.Canvas`, `System.Web.Fetch` and more, listed in [stdlib.md](stdlib.md).
- `JSObject` of `System.JS` is any JavaScript value. It reaches the rest by name:
  `JSGlobal("document").Call("createElement", "button")`.
- `external "game.js"` on a routine names a JavaScript file's own, `external "physics.wasm"` a wasm file's.
- In those units `external web;` after a type's `end;` says that the browser has the type, so it holds
  headings alone. `waits;` after a method's heading says that JavaScript gives a promise there: the
  call waits, and gives what the promise came to.
- Each of those units has a whole program that uses it, in the folder of `res/examples/web` named after it:
  `res/examples/web/Storage` for `System.Web.Storage`. `res/examples/web/README.md` lists them all. Read that
  one before you write against a unit: it shows the calls, the waits and the page they need, and it runs.
- An API no unit has is written from Web IDL as a C library is from its headers:
  `adam webimport mine.webimport.toml` (`res/webimport/howto.webimport.toml` explains every setting).
  The unit it writes is never edited either.

## Linking

- `@linklibrary "name";` links a library and `@addlibrarypath "folder";` says where to look.
- On Linux `external "foo"` also finds `libfoo.so` in a library path; `external "libfoo.so.3"` names
  one file. The machine's own folders, such as `/usr/lib`, are not searched: name the folder.
- `@copydll "file";` copies a shared library beside the program. On Linux copy the file the library
  calls itself (its SONAME, often `libfoo.so.3`), since that is the name the program loads.
- `@copyfile "$R:src/level.json";` copies any other file beside the program at every build: a picture, a
  level, or a script the page needs in a browser program. `@copydll` takes libraries only.
- A static library is built for one target. One made for Windows does not link into a Linux
  program: keep a file for each target and choose with `@ifdef`.
- A name a library lacks is an error of the link, not of `adam check`.

## A library for others to call

`module dll Name;` or `module lib Name;` builds one from its `public` routines. The build also writes
`Name.h` for C and `Name.pas` for Pascal hosts beside it. `@exportunit` exports an imported unit's routines too.

---
name: adam
description: Write, review, build, test and debug programs in the Adam programming language (AdamLang). Use for .adam source, Adam compiler diagnostics, an Adam project.toml, making, using or publishing Adam packages, C bindings (adam cimport), browser programs (wasm64-none-js), Adam.Embed and libAdam.
---

<!-- Written for Adam 0.8.0. Generated: an edit here is lost at the next release. -->

# Writing Adam

Adam is a compiled systems language with Pascal-like words and rules of its own. It is not Delphi,
not Free Pascal and not C++: a form you remember from one of those is often refused. This guide is
for Adam 0.8.0. Its programs and its first table are proven by the compiler: copy their forms.

How to work:

1. Read the table below, then the guide for your topic (the list at the end).
2. Look up every library routine before you call it (see "Find a routine").
3. `adam check` after each small step, then build and run. Fix the first error first.

## A whole program

The smallest useful one is `agent_square.adam` (below). Its file is named after its module.

`agent_square.adam`: a whole program to start from: a routine, a variable, a call and a line of output.

```adam
module exe agent_square;

func Square(const AValue: int64): int64;
begin
  return AValue * AValue;
end;

var
  GValue: int64;

begin
  GValue := Square(7);
  println("square {}", GValue);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
square 49
```

```text
adam build agent_square.adam -r             build and run (a debug build: checks, and a heap report)
adam build agent_square.adam -opt fast -r   the same, optimized: no checks of a debug build, no heap report
```

## Write this, not that

| Write | Not | Because |
| --- | --- | --- |
| `module exe Name;` | program Name; | The name is the file name without `.adam`, same case. |
| `import System.SysUtils, System.IO;` | uses, #include | One `import` line, after the directives. |
| `func Go(const AX: int64);` | procedure, function, void | Every routine is `func`; with no result type it returns nothing. |
| `return AValue * 2;` | Result := .., exit(..) | `return` is the only way to give a result. |
| `func Go(const AX: int64; var AY: int64);` | out AY, AX, AY: int64, commas between parameters | `;` between parameters, each with its own mode and type; what the caller receives is `var`. |
| `Go();` | Go; | A call always has its parentheses. |
| `int64, int32, float64, bool` | Integer, int, Double, boolean | The size is in the name. |
| `LIMIT: int64 = 5;` | LIMIT = 5; | A constant names its type. |
| `var GA: int64; .. begin GA := 1;` | var GA := 1; | A variable is declared with its type; the value is a statement of its own. |
| `GA := 1;` | GA = 1; | `:=` assigns, `=` compares. |
| `if GA = 1 then` | == |  |
| `if GA <> 1 then` | != |  |
| `if .. then .. else .. end;` | if .. then begin .. end; | No `begin` in a branch or a loop: `then`, `else` and `do` open it, one `end;` closes it. |
| `else, a nested if, its own end;` | elseif, elif, else if | There is no `elseif`. After three cases use `match`. |
| `match GA of 1: ..; else ..; end;` | case, switch |  |
| `leave; and skip;` | break, continue | `leave` ends the loop, `skip` goes to the next pass. |
| `for GA := 1 to 5 do` | for (i = 1; ..), for GA in 1..5, range | Both ends are included; `downto` counts down; from 1 to 0 runs no pass. |
| `for GA in GList do` | foreach, for var X in | The loop variable is declared in the `var` block first. |
| `GA++; or GA += 1;` | Inc(GA) |  |
| `println("{} items", GA);` | writeln, printf, "%d" | `{}` takes the next argument; `{:.2f}`, `{:>8}`, `{:x}` format it. `{{` writes a brace. |
| `"text"` | 'text' | `'x'` is one `char`; text is always in double quotes. |
| `FormatStr("{}", GA)` | Format, sprintf, IntToStr joined with + | `FormatStr` gives the text `println` would write. `+` joins strings only. |
| `len(GS)` | length, GS.Length | In bytes: a string is UTF-8. |
| `Substring(GS, 0, 3), IndexOf("b", GS, 0)` | Copy, Pos | From System.SysUtils. Positions count from 0; not found is -1. |
| `setlength(GA, 3);` | setlen, SetLength |  |
| `GList: List<int32>; .. GList.Add(2);` | GA := GA + [2]; GA.Add(2) of an array | No operator joins arrays. A `List<T>` (System.Collections) grows with `Add`; an array with `setlength`. |
| `setlength(GA, 0);` | GA := nil; | An array is empty, never nil. |
| `array[0..1] of int64 = [1, 2]` | = (1, 2) | An array value is in square brackets. |
| `Color = choices(Red, Green);` | enum, (Red, Green) |  |
| `Color.Red` | Red | A choices value is always written with its type. |
| `Colors = set of Color; .. GS: Colors;` | GS: set of Color; | A set type is named in a `type` block before a variable uses it. |
| `Point(X: 1, Y: 2)` | Point{1, 2}, Point.Create | A record value names its fields. |
| `GA div 2` | GA / 2 | `/` always gives a float64. |
| `GA & 3, GA \| 3, GA shl 1` | GA and 3 | `and`, `or`, `not` take bool only. |
| `int32(GA), float64(GA)` | a silent conversion | A number that might not fit is cast by name. |
| `int64('a'), char(65)` | Ord, Chr, atoi | A cast, for characters too. Text to a number: `TryStrToInt`. |
| `guard .. except .. finally .. end;` | try .. catch | `excmsg()` and `exccode()` tell what was raised. |
| `raise("bad");` | raise "bad"; throw |  |
| `Dog = object .. end;` | class, struct |  |
| `init(); begin .. end; and done;` | constructor, destructor | No `func` or `method` before them. |
| `self.A` | A | A method reaches its object through `self`. |
| `GD := ref Dog();` | Dog.Create, new Dog | `ref` shares the object, `own` has one owner. |
| `GD := nil;` | GD.Free, delete GD | The object ends with its last owner; leaving the routine is enough. |
| `GP := addr of GA; GP^ := 3;` | @GA, &GA, *GP | `GP: ptr to int64;`. A field is `GP->X`. |
| `S: string = "one\n" + "two\n";` | """one .. two""", '''..''' | Text is closed on its line: `\n` is a line end, and `+` joins the lines of a long one. |
| `// note, /* note */` | { note }, # note |  |
| `test "name" begin .. end; after the final end.` | a test above the body, a test framework | See the testing guide. |
| `raisecode(exccode(), excmsg());` | raise; to raise it again | In the `except`: the same code and text go on up. |
| `self.FDog := move(ADog);` | self.FDog := ADog; of an own | `ADog` is nil after it. |
| `virtual method Area(): float64; abstract;` | abstract method Area(): float64; | `abstract;` stands after the heading, in place of the body. |

## The shape of a file

1. `module exe Name;` (or `unit`, `dll`, `lib`)
2. directives, such as `@unitTestMode on;`
3. `import A, B;`
4. `const`, `type`, `var` blocks and routines, in any order; a name is declared above its first use
5. an exe's body, `begin .. end.`; a unit ends with `end.` alone
6. test blocks

A unit shows other files what it marks `public`, and `import` takes it by its file name from the same
folder: `Temperature.adam` (below)

`Temperature.adam`: a unit other programs import: `public` makes a routine visible to them, a routine without it stays the unit's own.

```adam
module unit Temperature;

public const
  FREEZING_CELSIUS: float64 = 0.0;

// No `public`: only this unit can call it
func Scaled(const AValue: float64): float64;
begin
  return AValue * 9.0 / 5.0;
end;

/// A temperature in Fahrenheit.
/// @param ACelsius the temperature in Celsius
/// @returns the same temperature in Fahrenheit
public func ToFahrenheit(const ACelsius: float64): float64;
begin
  return Scaled(ACelsius) + 32.0;
end;

end.
```

A unit: it is built into the program that imports it.

A routine's own variables stand in a `var` block between its first line and its `begin`:
`func Total(const ALast: int64): int64; var LSum: int64; begin .. end;`.

Every statement ends with `;`, the last one too. Every `if`, `for`, `while`, `match`, `guard`,
routine and type closes with its own `end;`. Names are case-sensitive.

Style, not grammar: Adam's own code starts a parameter with `A`, a local with `L` and a module's
variable with `G`, declares one variable per line and names types in PascalCase.

## A program that does some work

It imports two library units, reads and writes a file and handles a failure: `files_text.adam` (below).

`files_text.adam`: a text file written, read back and deleted, and a file that is not there: each routine answers false on a failure, nothing is raised.

```adam
module exe files_text;

import System.SysUtils, System.IO;

var
  GPath: string;
  GText: string;

begin
  GPath := TempDir() + "/adam_files_text.txt";
  if not WriteAllText(GPath, "first line\nsecond line") then
    println("could not write {}", GPath);
    return 1;
  end;
  println("wrote it");

  if ReadAllText(GPath, GText) then
    println("read back: {}", ReplaceStr(GText, "\n", ", "));
  end;

  if not ReadAllText(TempDir() + "/adam_no_such_folder/missing.txt", GText) then
    println("missing.txt could not be read, the text is empty: {}", GText = "");
  end;

  println("deleted: {}", DeleteFile(GPath));
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
wrote it
read back: first line, second line
missing.txt could not be read, the text is empty: true
deleted: true
```

## Everyday routines

These are the exact declarations. A `var` parameter receives a value.

```text
import System.SysUtils;

func Trim(const AText: string): string
func SplitString(const AText: string; const ADelimiters: string): StringArray
func JoinStrings(const AList: StringArray; const ASeparator: string; const AFirst: int64; const ACount: int64): string
func JoinStrings(const AList: StringArray; const ASeparator: string): string
func Substring(const AText: string; const AFrom: int64; const ACount: int64): string
func IndexOf(const ASubText: string; const AText: string; const AFrom: int64): int64
func StartsStr(const ASubText: string; const AText: string): bool
func EndsStr(const ASubText: string; const AText: string): bool
func ReplaceStr(const AText: string; const AFromText: string; const AToText: string): string
func UpperCase(const AText: string): string
func LowerCase(const AText: string): string
func TryStrToInt(const AText: string; var AValue: int64): bool
func StrToIntDef(const AText: string; const ADefault: int64): int64
func TryStrToFloat(const AText: string; var AValue: float64): bool
func IntToStr(const AValue: int64): string
```

```text
import System.IO;

func FileExists(const APath: string): bool
func DirectoryExists(const APath: string): bool
func ReadAllText(const APath: string; var AText: string): bool
func WriteAllText(const APath: string; const AText: string): bool
func DeleteFile(const APath: string): bool
func ForceDirectories(const APath: string): bool
func GetFiles(const ADir: string; var AList: StringArray): bool
func GetFiles(const ADir: string; const AMask: string; const ARecursive: bool; var AList: StringArray): bool
func TempDir(): string
func ExeDir(): string
func CurrentDir(): string
```

```text
import System.Collections;

type List<T> = object
  property Count: int64 read FCount
  property Items[AIndex: int64]: T read; write
  method Add(AItem: T)
  method Insert(const AIndex: int64; AItem: T)
  method Delete(const AIndex: int64)
  method RemoveLast(): T
  method Clear()
  const method IndexOf(const AItem: T): int64
  const method Contains(const AItem: T): bool
  method Remove(const AItem: T): bool
  method Reverse()
  method Sort()
  const method ToArray(): array of T
  const method Each(): array of T
type Map<K, V> = object
  property Count: int64 read FCount
  property Items[const AKey: K]: V read; write
  method Put(const AKey: K; AValue: V)
  const method Get(const AKey: K): V
  const method TryGet(const AKey: K; var AValue: V): bool
  const method Has(const AKey: K): bool
  method Remove(const AKey: K): bool
  method Clear()
  const method Keys(): array of K
  const method Each(): array of K
  const method Values(): array of V
```

No import is needed for `println`, `len`, `setlength`, `FormatStr`, `raise`, `Halt`, `ExitCode`,
`paramcount` and `paramstr`: they are built in. All built-in names: [builtins.md](references/builtins.md).

## Find a routine

Never call a name you have not seen declared. Adam's own files are beside the adam program: find it
with `where adam` on Windows or `which adam` on Linux; if it is not on the PATH, ask the user
where Adam was unzipped. In the folder adam is in:

- `res/libs/std/*.adam` is the standard library. Search it for `public func` and the word you
  need. The `///` lines above a declaration say what it does, what it returns and how it fails.
- `res/examples` holds complete, commented programs.
- `res/docs/index.html` is the whole documentation, offline (in a release).

[stdlib.md](references/stdlib.md) lists the common tasks and what each unit is for.

## Prove it

| Command | What it proves |
| --- | --- |
| `adam check Name.adam` | the source is right Adam; nothing is built, nothing linked |
| `adam build Name.adam -r` | it links and runs; exit code and output are the program's; `Leaked: 0` in the heap report |
| `adam build Name_tests.adam -r` | its tests pass: the exit code is the number that failed |
| `adam build Name.adam -opt fast -r` | the optimized build behaves the same |
| `adam build Name.adam -t x86_64-linux-gnu` | it builds for Linux too (`-t x86_64-windows-gnu` for Windows) |
| `adam build Name.adam -t wasm64-none-js -r` | a browser program runs, shown in a window |

A build writes into the folder `output`, made where you run it (a project's own folder for a project);
nothing in it is source.

Say which of these you ran and what you saw. If there is no adam to run, say the code is unproven.

An error reads `file(line,column): Error CODE: message`, with the source line and a caret under
it. When it ends in `did you mean 'X'?`, try X first. Look the code up in
[errors.md](references/errors.md). If one mistake gives several errors, the first is the real one;
an error at the very end of a file is usually a missing `end;` or an `else if` further up. Never
silence a failing test, and never invent an option: `adam help build` lists them.

## Read next

| For | Read |
| --- | --- |
| types, routines, loops, strings, generics, units | [language.md](references/language.md) |
| objects, `own` / `ref` / `weak`, when things end, leaks | [ownership.md](references/ownership.md) |
| files, text, lists, settings, time, other programs; every unit | [stdlib.md](references/stdlib.md) |
| making a project, using packages, targets, assets, commands | [projects.md](references/projects.md) |
| making a package of your own, publishing it, a new version | [packages.md](references/packages.md) |
| tests, contracts, failures | [testing.md](references/testing.md) |
| tasks, parallel loops, locks | [concurrency.md](references/concurrency.md) |
| calling C, binding a C library | [interop.md](references/interop.md) |
| a rarer form: `overlay`, `extend`, `forward`, `threadstatic`, `emit` | [forms.md](references/forms.md) |
| a program for a browser: a game, a page, JavaScript | [browser.md](references/browser.md) |
| compiling Adam inside a running program | [embedding.md](references/embedding.md) |
| closures, sequences, reflection, code that runs while compiling | [advanced.md](references/advanced.md) |
| what compiles but surprises | [traps.md](references/traps.md) |
| every built-in name, keyword and directive | [builtins.md](references/builtins.md) |
| every error code: meaning and fix | [errors.md](references/errors.md) |
| programs to copy and run | [examples](examples/README.md) |

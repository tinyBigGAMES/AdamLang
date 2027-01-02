<!-- Written for Adam 0.9.0. Generated: an edit here is lost at the next release. -->

# Built-in names, words and directives

## Built-in routines

Available everywhere, with no import.

| Name | Takes | |
| --- | --- | --- |
| `len` | (string, wstring or array) | The length of a string, a wstring or an array: `len("four")` is 4. |
| `size` | (a type) | The size of a type in bytes: `size(int64)` is 8. |
| `align` | (a type) | The alignment of a type in bytes: `align(int64)` is 8; a record's is its largest field's, or its `align(n)`. |
| `offset` | (a record type's field: T.field) | A field's byte offset from the start of its record: `offset(Vertex.color)`; a field of a field or an array field's element too (`offset(Vertex.position[1])`). |
| `utf8` | (wstring) | A wstring's text as a UTF-8 string. |
| `paramcount` | () | How many command-line arguments the program got, after its own name. |
| `paramstr` | (int32) | Command-line argument N, `paramstr(0)` the program's own name; "" past the last one. |
| `getmem` | (int64) | Allocates N bytes and gives a pointer to them; `freemem` frees them. |
| `resizemem` | (pointer, int64) | Resizes a block from `getmem` to N bytes and gives its pointer (the block may move). |
| `exccode` | () | In a `guard`'s `except`, the code of the exception being handled. |
| `excmsg` | () | In a `guard`'s `except`, the message of the exception being handled. |
| `alive` | (weak) | True while the object a `weak` watches still exists. |
| `lock` | (weak) | A `ref` to the object a `weak` watches, nil once it is gone. |
| `ready` | (task) | True once a task's call has ended (a result or an exception), without waiting. |
| `atomicadd` | (int32, int64, uint32 or uint64 variable, its type) | Adds N to a shared variable in one atomic step and gives its old value. |
| `atomicswap` | (int32, int64, uint32, uint64 or ptr variable, its type) | Writes N to a shared variable in one atomic step and gives its old value. |
| `atomiccas` | (int32, int64, uint32, uint64 or ptr variable, its type, its type) | Writes N to a shared variable only when it equals E, in one atomic step; true when it wrote. |
| `atomicload` | (int32, int64, uint32, uint64 or ptr variable) | Reads a shared variable atomically. |
| `ProjectPassword` | () | The project file's pack password, handed to the program scrambled; "" when there is none. Project builds only. |
| `FormatStr` | (format string, its arguments) | The text `print` would write, as a string: `FormatStr("{} + {}", 1, 2)` is `1 + 2`. |
| `create` | (record or overlay pointer variable) | Allocates the record or overlay a pointer variable points to, zeroed: `create(LP)` |
| `destroy` | (record or overlay pointer variable) | Frees what `create` made and sets the pointer to nil: `destroy(LP)` |
| `freemem` | (pointer) | Frees a block from `getmem`. |
| `setlength` | (dynamic array or string variable, int64) | Sets the length of a dynamic array or a string: `setlength(LItems, 10)` |
| `raise` | (string) | Raises an exception with a message: `raise("bad input")` |
| `raisecode` | (int32, string) | Raises an exception with a code and a message: `raisecode(2, "bad input")` |
| `print` | a format string, its arguments | Writes formatted text to the console: `print("{} items", LCount)`. `{}` takes the next argument. |
| `println` | a format string, its arguments | Writes formatted text to the console and ends the line: `println("{} items", LCount)` |
| `eprint` | a format string, its arguments | Writes formatted text to stderr, as `print` does to the console: `eprint("{} failed", LName)` |
| `eprintln` | a format string, its arguments | Writes formatted text to stderr and ends the line, as `println` does to the console: `eprintln("{} failed", LName)` |
| `atomicstore` | (int32, int64, uint32, uint64 or ptr variable, its type) | Writes N to a shared variable atomically. |
| `testAssert` | (bool) | In a test block, fails the test when the condition is false. |
| `testAssertTrue` | (bool) | In a test block, fails the test unless the value is true. |
| `testAssertFalse` | (bool) | In a test block, fails the test unless the value is false. |
| `testAssertNil` | (pointer) | In a test block, fails the test unless the pointer is nil. |
| `testAssertNotNil` | (pointer) | In a test block, fails the test when the pointer is nil. |
| `testFail` | (string) | In a test block, fails the test with a message. |
| `testAssertEqualInt` | (int64, int64) | In a test block, fails the test unless the two integers are equal. |
| `testAssertEqualUInt` | (uint64, uint64) | In a test block, fails the test unless the two unsigned integers are equal. |
| `testAssertEqualFloat` | (float64, float64) | In a test block, fails the test unless the two floats are equal. |
| `testAssertEqualStr` | (string, string) | In a test block, fails the test unless the two strings are equal. |
| `testAssertEqualBool` | (bool, bool) | In a test block, fails the test unless the two bools are equal. |
| `testAssertEqualPtr` | (pointer, pointer) | In a test block, fails the test unless the two pointers are equal. |
| `workerindex` | () | In a `for parallel` body, the worker running this pass (0 is the calling thread). |
| `workercount` | () | In a `for parallel` body, how many workers the loop runs on. |
| `cancel` | (task) | Asks a task's call to stop by setting its cancel flag; the call reads it with `cancelled()`. |
| `cancelled` | () or (task) | True once the task was cancelled; `cancelled()` reads the flag of the task running on this thread. |
| `pull` | (sequence of T, a variable of type T) | Takes the next value of a sequence into a variable: true, or false once the sequence has ended. |
| `byteswap` | (an integer) | An integer with its bytes reversed: `byteswap(uint16(0x1234))` is 0x3412. |
| `leadingzeros` | (an integer) | The zero bits above an integer's highest set bit (its width for 0). |
| `trailingzeros` | (an integer) | The zero bits below an integer's lowest set bit (its width for 0). |
| `popcount` | (an integer) | The number of set bits of an integer. |
| `hash` | (a value) | A uint64 hash of a value, the same on every target and every run; a record or object type gives its own with `operator hash`. |
| `nameof` | (a choices value, or a type) | The name of a choices value or of a type, as a string: `nameof(Color.Red)` is "Red". |
| `sourcehash` | () | A uint64 hash of the build's sources, the same on every host; main module only. |
| `sourcefile` | () | The name of the source file it is written in (no folder), as a string; written as a parameter default, the calling file's. |
| `sourceline` | () | The line it is written on, as an int32; written as a parameter default, the line of the call. |
| `move` | (a variable, field or element: own, ref, weak, string, wstring, dynamic array or ref func) | Hands over what a variable holds and leaves the variable empty: `self.FEngine := move(AEngine);` |
| `ident` | (string) | In meta code, the CodeName a string spells, one the program around it sees: `ident("Get" + AName)`. |

From the runtime, also with no import: `Halt(1)` ends the program with a code, `ExitCode` is the code it
will end with, `AtExit(Handler)` runs a routine as it ends and `FlushOutput()` writes out what is
still waiting.

## Words

A keyword is never a name. A context word is special only in its own place and may be a name elsewhere.

### Keywords

| Word | |
| --- | --- |
| `module` | Starts every source file: `module exe Name;`, `module dll Name;`, `module lib Name;`, `module unit Name;` or `module mem Name;` names the module and what it builds. |
| `exe` | A module kind: the module builds a program (an executable) and is the main module of its build. |
| `dll` | A module kind: the module builds a shared library (a DLL on Windows, a shared object on Linux) exporting its `public` routines. |
| `lib` | A module kind: the module builds a static library (an archive) that other programs link. |
| `unit` | A module kind: a unit, imported by other modules and compiled into the build of the program that imports it. |
| `mem` | A module kind: a module compiled into memory at run time by the program hosting it (never by `adam build`); like a dll it has no main block. |
| `import` | Brings units into scope: `import System.SysUtils, System.IO;` makes their `public` declarations visible here. |
| `initialize` | A module section run once when the program starts, before the main block, in import order. |
| `finalize` | A module section run once when the program ends, in reverse import order, however it ends (return, Halt or an uncaught raise). |
| `begin` | Opens a block of statements that `end` closes: a routine body, the main block or a nested block. |
| `end` | Closes a block, a type (`record .. end`) or a statement (`if .. end;`); the main block ends with `end.` |
| `var` | Declares variables (`var LCount: int32;`); a `var` parameter is passed by reference, so the routine can change the caller's variable. |
| `const` | Declares constants (`const ADAM_MAX: int32 = 10;`); a `const` parameter is read-only and passed with no copy; a `const method` leaves its object unchanged. |
| `type` | Declares types: `type Point = record X: int32; Y: int32; end;` |
| `func` | Declares a routine: `func Add(const A: int32; const B: int32): int32;`. Also a routine type `func(..)` and a func literal `func(..) begin .. end` (a closure). |
| `forward` | Announces a routine or a type declared further down, so code before it can name it: `forward func Later(): int32;` |
| `method` | Declares a routine of an object type, run on an object (`self`): `method Grow(const AStep: int32);` |
| `public` | Exports a declaration from its module (`public func`, `public type`, `public const`); without it a declaration is private to its module. |
| `clink` | C linkage: the routine uses its plain C name and the C calling convention, so C can call it or it binds a C function. |
| `cpplink` | C++ linkage: the routine gets a mangled (Itanium) symbol, so a C library's routine of the same name never clashes with it at link time. |
| `external` | Binds a declaration to a library's symbol: `external "user32";` after its heading (`name "sym"` binds another symbol name). |
| `record` | A value type of named fields, copied on assignment: `Point = record X: int32; Y: int32; end;`. It may declare operators. |
| `object` | A type with fields, methods, properties and init / done; it may inherit (`object(Base)`) and implement interfaces, and is held by `own`, `ref` or `weak`. |
| `overlay` | A type whose fields share one storage (C's `union`): `overlay I: int64; F: float64; end` |
| `choices` | An enumeration: `Color = choices(Red, Green, Blue);`. A value is always written with its type: `Color.Red`. |
| `array` | An array type: `array[0..9] of int32` (static) or `array of string` (dynamic, sized with `setlength`). |
| `of` | Names an element type (`array of T`, `set of T`, `sequence of T`); also `match X of`. |
| `ptr` | A pointer type: `ptr to T` (typed), `ptr` (untyped), `ptr to const T` (a read-only target). `P^` is what P points to. |
| `to` | In `ptr to T`, the type pointed to; in `for I := A to B do`, the loop counts up. |
| `set` | A set type over a choices type or a small integer range: `set of Color`. Test a member with `in`. |
| `packed` | Lays a record out with no padding between its fields; `packed(N)` aligns its fields to at most N bytes (C's `#pragma pack(N)`). |
| `align` | Sets a record's alignment in bytes: `record align(16) .. end`; in an expression, `align(T)` is a type's alignment in bytes (`align(int64)` is 8). |
| `if` | Runs its statements when the condition is true: `if X > 0 then .. else .. end;` |
| `then` | Ends an `if` condition: `if X > 0 then` |
| `else` | The other branch: of an `if`, of a `match` (no arm matched) or of a `trylock` (the mutex was not taken). |
| `while` | Repeats its statements while the condition is true, testing before each pass: `while X < 10 do .. end;` |
| `do` | Starts the body of a `while`, `for`, `for .. in`, `lock` or `trylock`. |
| `for` | A counted loop: `for I := 0 to 9 do .. end;` (`downto` counts down). `for X in Items do` walks an array, a string, a set or a sequence; `for parallel` runs the passes on worker threads. |
| `downto` | In `for I := A downto B do`, the loop counts down. |
| `repeat` | Repeats its statements until the condition is true, testing after each pass: `repeat .. until LDone;` |
| `until` | Ends a `repeat` loop with its stop condition. |
| `match` | Runs the arm whose label matches the value: `match K of 1, 2: .. 3..9: .. else .. end;` |
| `guard` | Runs its statements under exception handling: `guard .. except .. finally .. end;`. `except` runs on a raise, `finally` always. |
| `except` | In a `guard`, the statements run when its body raised; `exccode()` and `excmsg()` read the exception. |
| `finally` | In a `guard`, the statements that always run, whether its body raised or not. |
| `return` | Leaves the routine, giving its value when it has one: `return X;`. In an exe's main block `return N;` sets the exit code. |
| `leave` | Leaves the innermost loop (C's `break`). |
| `skip` | Goes on with the next pass of the innermost loop (C's `continue`). |
| `or` | Logical or of two bools; bitwise or of two integers. |
| `and` | Logical and of two bools; bitwise and of two integers. |
| `xor` | Exclusive or: of two bools, or bit by bit of two integers. |
| `not` | Logical not of a bool; bitwise not of an integer. |
| `in` | Membership: `X in S` is true when X is a member of the set S. Also `for X in Items do`. |
| `shl` | Shifts an integer's bits left: `X shl 2` |
| `shr` | Shifts an integer's bits right: `X shr 2` |
| `div` | Integer division, the remainder dropped: `7 div 2` is 3. |
| `mod` | The remainder of an integer division: `7 mod 2` is 1. |
| `addr` | `addr of X` is a pointer to X. |
| `true` | The bool value true. |
| `false` | The bool value false. |
| `nil` | The empty pointer: no object, no memory, no routine. |
| `self` | Inside a method, the object it runs on. |
| `parent` | Inside a method, the parent type's version of a member: `parent.init(..)` |
| `varargs` | Reads the variable arguments of a routine declared with `...`: `varargs.count`, `varargs.next(int32)`, `varargs.get(I, T)`. |
| `test` | A unit test after the module's `end.`: `test "adds" begin .. end;`, run by `@unitTestMode on;` |
| `mutex` | A lock for `lock (M) do .. end;` and `trylock`: zero is unlocked, the thread holding it may take it again, never copied. |
| `virtual` | A method or property that a descendant type may override. |
| `operator` | Declares an operator of a record or object type: `operator +(const A: Vec; const B: Vec): Vec;` |
| `threadstatic` | Declares module variables with one copy per thread: `threadstatic GCount: int64;` |
| `default` | Marks an indexed property as its object's default: `O[I]` reads it. |
| `literal` | A parameter mode: the argument must be a compile-time constant (a literal or a constant's name); it is passed as `const`. |

### Builtin types

| Word | |
| --- | --- |
| `int8` | A signed 8-bit integer, -128 to 127. |
| `int16` | A signed 16-bit integer, -32768 to 32767. |
| `int32` | A signed 32-bit integer, -2147483648 to 2147483647. |
| `int64` | A signed 64-bit integer. |
| `uint8` | An unsigned 8-bit integer, 0 to 255. |
| `uint16` | An unsigned 16-bit integer, 0 to 65535. |
| `uint32` | An unsigned 32-bit integer, 0 to 4294967295. |
| `uint64` | An unsigned 64-bit integer. |
| `clong` | C's `long`, sized by the target: 4 bytes on x86_64-windows-gnu, 8 on x86_64-linux-gnu and wasm64-none-js. |
| `culong` | C's `unsigned long`, sized by the target: 4 bytes on x86_64-windows-gnu, 8 on x86_64-linux-gnu and wasm64-none-js. |
| `float32` | A 32-bit IEEE 754 float (C's `float`). |
| `float64` | A 64-bit IEEE 754 float (C's `double`). |
| `bool` | A truth value: `true` or `false`. |
| `char` | One 8-bit character, a byte of UTF-8 text (C's `char`). |
| `wchar` | One 16-bit character, a UTF-16 code unit: an element of a wstring. |
| `string` | UTF-8 text, reference counted and copied on write; `len(S)` is its length. |
| `wstring` | UTF-16 text, reference counted and copied on write; `utf8(W)` gives it as a string. |

### Context words

| Word | |
| --- | --- |
| `abstract` | A method or property accessor with no body here: every concrete descendant gives one. |
| `as` | Casts an object or interface to a type, checked when it runs: `LShape as Circle` |
| `async` | Starts a call on another thread and gives its `task`: `LTask := async Work(1);`. `async begin .. end` runs a block. |
| `auto` | As a generic routine's result type, `: auto` gives each instance the type of its first `return` value: `func Twice<T>(const A: T): auto;` |
| `await` | Waits for a task to end and gives its result: `LValue := await LTask;` |
| `copy` | Declares an object type's copy routine, run when a value of it is copied: `copy(const AFrom: Box);`. Also `varargs.copy()`. |
| `defer` | Runs a statement when its enclosing statement list ends, however it ends (return, leave, raise): `defer CloseFile(LF);` |
| `done` | Declares an object type's teardown, run when the object is released: `done; begin .. end;` |
| `embed` | Embeds a type's fields and members into an object type, reachable as its own: `embed Place: SourcePlace;` |
| `emit` | Puts a piece of code where it stands, checked as if typed there: `emit MakeReader("Count");` |
| `ensures` | What a routine promises back, checked at every normal return in a debug build; `result` is the value returned: `ensures result >= 0;` |
| `entry` | After `external mem`, marks a routine the host calls and a mem module implements (a public routine of the same name and heading): `func Tick(const ADt: double); external mem entry;` |
| `extend` | Adds methods, properties and operators to an existing type, a generic one too: `extend Vector2 .. end;`, `extend List<T> .. end;` |
| `final` | An object type nothing may inherit from, or a virtual method or property no descendant may override. |
| `from` | In `yield from S;`, hands out every value of the sequence S. |
| `hash` | `operator hash` gives a record or object type its hash for `hash(X)` and for Map / Set keys. |
| `hidden` | Hides a member of an object type: only the type itself reaches it. |
| `implements` | Lists the interfaces an object type implements: `object implements IShape` |
| `init` | Declares an object type's initializer, run by `own T(..)`, `ref T(..)` or a value `T(..)`: `init(const ASize: int32);` |
| `inline` | Marks a routine whose body is copied into every call, at every @optimize level (debug too): no call is made, no frame. |
| `interface` | A type of method and property headings that object types implement, reached through any object that implements it. |
| `invariant` | What an object always holds, checked around each call from outside it in a debug build: `invariant FCount >= 0;` |
| `is` | Tests an object's type when it runs: `if LShape is Circle then` |
| `keep` | After a `module mem`'s own module variable, hands its value to the next module at a Swap (hot reload with state): `GScore: int64 = 0; keep;` |
| `lock` | `lock (M) do .. end;` runs its statements holding the mutex M, released however they end. |
| `meta` | Runs in the compiler: `meta(E)` puts the value E gives into the program, `meta func` is a routine only such code calls. |
| `name` | In an `external` clause, the library's symbol when it differs from the declaration's name: `external "lib" name "sym";` |
| `noreturn` | Marks a routine that never returns (as `Halt`): what follows a call of it is unreachable. |
| `old` | In an `ensures`, the value an expression had on entry: `ensures FCount = old(FCount) + 1;` |
| `override` | Replaces a virtual method or property of the parent type. |
| `own` | An owning pointer: `own T` holds an object alone and frees it when it goes; `own T(..)` makes one. |
| `parallel` | `for parallel I := 0 to N - 1 do .. end;` runs the passes on worker threads; `for parallel (W)` sets how many. |
| `property` | Declares a property of an object type: `property Size: int32 read FSize; write FSize;` |
| `quote` | Makes a piece of code in meta code: `quote expr(A + 1)`, `quote type(array of T)`, `quote stmt .. end`, `quote decl .. end`. |
| `read` | A property's getter: a field's name or a body. |
| `ref` | A shared, counted pointer: `ref T` holds an object with others and frees it when the last one goes; `ref T(..)` makes one; `ref func(..)` is a closure type. |
| `requires` | What a call must give a routine, checked on entry in a debug build, a failure naming the call: `requires ABy <> 0;` |
| `sequence` | A generator type: `sequence of T`, given by a func that yields its values, walked by `for .. in` or `pull`. |
| `splice` | In a quote, puts a piece of code, a name or a value there: `quote expr(splice(E) * 2)` |
| `static` | A method called on its type, with no object: `static method FromFile(const APath: string): JSON;`, called as `JSON.FromFile(..)`. |
| `task` | A call started by `async`: `task int32`. `await` gives its result; `ready`, `cancel` and `cancelled` act on it. |
| `trylock` | `trylock (M) do .. else .. end;` takes the mutex M only when it is free, else runs the `else`. |
| `wait` | In `trylock (M) wait N do`, waits up to N milliseconds for the mutex. |
| `waits` | After a method's heading in an `external web` type: the browser answers later, and the call waits until it has. |
| `weak` | A watching pointer: `weak T` sees an object without keeping it alive; `alive(W)` tests it, `lock(W)` gives a `ref` to it. |
| `web` | `external web;` after a type of headings, an `extend` or a variable: the browser has it. |
| `when` | After a test's name, the condition it needs to run: `test "draws" when GPUReady() begin .. end;`; false: the test is NOT RUN. |
| `write` | A property's setter: a field's name or a body. |
| `yield` | In a sequence's func, hands out the next value: `yield X;`. `yield from S;` hands out all of S. |

### Questions

| Word | |
| --- | --- |
| `::name` | The name as declared; of a type its own: `Player.Health::name` is `"Health"`. |
| `::type` | Its type, usable where a type stands: `LSame: Player.Health::type;`. As a value, the type's name. |
| `::kind` | What sort of type it is, a `TypeKind`: `if T::kind = TypeKind.Record then` |
| `::size` | The size of its type, in bytes. |
| `::align` | The alignment of its type, in bytes. |
| `::offset` | Where a field starts in its type, in bytes. |
| `::index` | Its place in the list it is in, from 0: a field, a method, a choices value or a parameter. |
| `::doc` | The text of its `///` comment, `""` for none. |
| `::element` | The type of what an array, a set, a pointer, an `own`, a `ref`, a string or a task holds. |
| `::parent` | The type a type extends. |
| `::result` | The type a routine or a method returns. |
| `::fields` | The list of a type's fields, a parent's first: `for F in Player::fields do`, `Player::fields.count`, `Player::fields["Health"]`. |
| `::methods` | The list of a type's methods, a parent's first: walked, counted and indexed as `fields` is. |
| `::values` | The list of a choices type's values, in written order. |
| `::params` | The list of a routine's or a method's parameters, in written order. |
| `::attributes` | The list of the attributes written before it: `Hidden in Player.Id::attributes`, `Player.Health::attributes[Range].Max`. |
| `::fullname` | The name with its module and what declares it before it (`Game.Player`): no two types share one. |
| `::runtime` | The type, field, method or value as something to ask while the program runs: `ref TypeInfo`, `ref FieldInfo`, `ref MethodInfo` or `ref ValueInfo`. |
| `::dynamic` | The `ref TypeInfo` of the real type of the object behind a value, whatever parent, interface, `ref` or pointer it is seen through. |

## Directives

They start with `@` and end with `;`, except the conditional ones. Most stand right after the module line.

| Directive | |
| --- | --- |
| `@optimize` | The build's optimization level: `@optimize debug;` (or safe, fast, small). Only in the main module's prologue; `adam -opt` wins over it. Main module only. |
| `@subsystem` | A Windows exe's subsystem: `@subsystem console;` or `@subsystem gui;` (no console window). Main module only. |
| `@addverinfo` | `@addverinfo on;` stamps the exe's version info from the `@vi*` directives (Windows). Main module only. |
| `@unitTestMode` | `@unitTestMode on;` runs the test blocks instead of the main block; the exit code is the number of failed tests. Main module only. |
| `@contracts` | `@contracts on;` keeps the checks of `requires`, `ensures` and `invariant` in a release build; a debug build always checks them. Main module only. |
| `@reflection` | `@reflection on;` lets the running program find this module's public types by name (`FindType("Game.Player")`). |
| `@vimajor` | The version's major number (0 to 65535, or an integer constant's name), stamped with `@addverinfo on;` Main module only. |
| `@viminor` | The version's minor number (0 to 65535, or an integer constant's name), stamped with `@addverinfo on;` Main module only. |
| `@vipatch` | The version's patch number (0 to 65535, or an integer constant's name), stamped with `@addverinfo on;` Main module only. |
| `@viproductname` | The version info's product name (a string, or a string constant's name). Main module only. |
| `@videscription` | The version info's file description (a string, or a string constant's name). Main module only. |
| `@vifilename` | The version info's original file name (a string, or a string constant's name). Main module only. |
| `@vicompanyname` | The version info's company name (a string, or a string constant's name). Main module only. |
| `@vicopyright` | The version info's copyright text (a string, or a string constant's name). Main module only. |
| `@exeicon` | The exe's icon, an icon file: its file icon on Windows, its window's icon on other targets. Main module only. |
| `@addmodulepath` | Adds a folder where `import` finds units: `@addmodulepath "$P:src";` Main module only. |
| `@outputpath` | The build's output folder; `adam -o` wins over it. Main module only. |
| `@target` | The build's target triple: `@target "x86_64-linux-gnu";`. `adam -t` wins over it. |
| `@copydll` | Copies a DLL beside the built program. |
| `@copyfile` | Copies a file of any kind beside the built program: `@copyfile "$R:levels/first.lvl";` |
| `@linklibrary` | Links a library by name: `@linklibrary "user32";` |
| `@addlibrarypath` | Adds a folder searched for `@linklibrary` and `external` libraries. |
| `@breakpoint` | A breakpoint: the debugger stops here. |
| `@message` | Reports a message when the build reads it: `@message warn "text";` (hint, warn, error or fatal). |
| `@addresdata` | Builds a file into the binary under a key, read back when it runs with `FindResData`: `@addresdata "logo" "$P:logo.png";` (the path may be a string constant's name). |
| `@exportunit` | In a dll's or a lib's main module, exports a unit it imports as its own: the unit's public `clink` routines and public variables join the export table and the C header: `@exportunit "Game.API";` Main module only. |
| `@define` | Defines a name for the conditional directives: `@define FAST` |
| `@undef` | Removes a defined name: `@undef FAST` |
| `@ifdef` | Compiles what follows only when the name is defined: `@ifdef DEBUG .. @endif` |
| `@ifndef` | Compiles what follows only when the name is not defined: `@ifndef TARGET_X86_64_WINDOWS_GNU .. @endif` |
| `@elseif` | In an `@ifdef` / `@ifndef`, the next branch, taken when its name is defined. |
| `@else` | In an `@ifdef` / `@ifndef`, the branch taken when no other was. |
| `@endif` | Ends an `@ifdef` / `@ifndef`. |

The names `@ifdef` can test: `DEBUG`, `RELEASE`, `RELEASE_FAST` (and `_SAFE`, `_SMALL`),
`TARGET_X86_64_WINDOWS_GNU`, `TARGET_X86_64_LINUX_GNU`, `ADAM`, `BUILD_EXE` (and `_DLL`, `_LIB`), and
those of `@define`.

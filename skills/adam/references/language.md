<!-- Written for Adam 0.8.0. Generated: an edit here is lost at the next release. -->

# The language

## Units and programs

A file is one module. `public` lets importers see a declaration; everything else stays private. A
unit is found by its file name, in the importing file's folder first, then the library's. Here is a unit `Temperature.adam` (below):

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

And a program that imports it, `temperature_show.adam` (below):

`temperature_show.adam`: a program that imports a unit of its own: the file Temperature.adam beside it is found by its name.

```adam
module exe temperature_show;

import Temperature;

begin
  println("water freezes at {}", ToFahrenheit(FREEZING_CELSIUS));
  println("water boils at {}", ToFahrenheit(100.0));
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
water freezes at 32
water boils at 212
```

- An imported name is written bare, or as `Temperature.ToFahrenheit` where two units share it.
- An `exe` has a body. A `unit`, `dll` or `lib` has none.
- `initialize` and `finalize` sections run before and after a program's body.
- A unit in another folder is found with `@addmodulepath "path";` in the main module.

## Values, constants and parameters

Shown by `declarations_basics.adam` (below):

`declarations_basics.adam`: a constant names its type, a variable starts at zero, a const parameter is read only and a var parameter is the caller's own variable.

```adam
module exe declarations_basics;

const
  LIMIT: int64 = 3;

var
  GTotal: int64;

// AValue doubled
func Twice(const AValue: int64): int64;
begin
  return AValue * 2;
end;

// The caller's own variable, grown by one
func Bump(var AValue: int64);
begin
  AValue := AValue + 1;
end;

begin
  println("starts at {}", GTotal);
  Bump(GTotal);
  GTotal := Twice(GTotal) + LIMIT;
  println("now {}", GTotal);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
starts at 0
now 5
```

- `const` is the usual parameter: read only, and large values are not copied. `var` is the caller's
  own variable. `literal` takes only a constant. With no word, the routine gets its own copy.
- A trailing parameter may have a default: `func Greet(const AText: string = "hi");`.
- Two routines may share a name when their parameter types differ.
- A routine used above its body is announced first with `forward`.
- `inline` after a heading copies the routine into its callers. `noreturn` says it never comes back.
- A default of `sourcefile()` or `sourceline()` gives the place of the call.

## Types

| Kind | Types |
| --- | --- |
| Whole numbers | `int8` `int16` `int32` `int64` `uint8` `uint16` `uint32` `uint64` |
| Other numbers | `float32` `float64` |
| Text | `string` (UTF-8), `char` (one byte), `wstring` and `wchar` (UTF-16, for Windows calls) |
| Truth | `bool`: `true`, `false` |

Records, choices and arrays, in `types_records.adam` (below):

`types_records.adam`: a choices type, a record built by its field names, a dynamic array of records and a match over a choice.

```adam
module exe types_records;

type
  Suit = choices(Hearts, Spades);

  Card = record
    Rank: int32;
    Kind: Suit;
  end;

// The card in words
func Describe(const ACard: Card): string;
var
  LSuit: string;
begin
  match ACard.Kind of
    Suit.Hearts:
      LSuit := "hearts";
    Suit.Spades:
      LSuit := "spades";
  end;
  return FormatStr("{} of {}", ACard.Rank, LSuit);
end;

var
  GHand: array of Card;
  GIndex: int64;

begin
  setlength(GHand, 2);
  GHand[0] := Card(Rank: 7, Kind: Suit.Hearts);
  GHand[1] := Card(Rank: 12, Kind: Suit.Spades);
  for GIndex := 0 to len(GHand) - 1 do
    println("{}", Describe(GHand[GIndex]));
  end;
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
7 of hearts
12 of spades
```

- `array of T` grows with `setlength`; `array[0..9] of T` has a fixed size. Both take `[1, 2, 3]`.
- `record(Base)` extends a record. `packed` and `align(N)` lay a record out for C. An `overlay`
  is C's union.
- A set needs a name first: `Colors = set of Color;` in a `type` block. It and a pointer, `ptr to T`, in `types_sets_pointers.adam` (below):

`types_sets_pointers.adam`: a set of a choices type, a pointer to a record reached with -> and ^, and a static array filled by an array literal.

```adam
module exe types_sets_pointers;

type
  Color = choices(Red, Green, Blue);

  Colors = set of Color;

  Point = record
    X: int32;
    Y: int32;
  end;

var
  GMix: Colors;
  GSpot: Point;
  GWhere: ptr to Point;
  GFixed: array[0..2] of int32;

begin
  GMix := [Color.Red, Color.Blue];
  println("green in the mix: {}", Color.Green in GMix);
  GMix += [Color.Green];
  println("green now: {}", Color.Green in GMix);
  GWhere := addr of GSpot;
  GWhere->X := 4;
  GWhere^.Y := 9;
  println("{}, {}", GSpot.X, GSpot.Y);
  GFixed := [2, 3, 5];
  println("{} elements, the last {}", len(GFixed), GFixed[2]);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
green in the mix: false
green now: true
4, 9
3 elements, the last 5
```

## Operators and conversions

Shown by `expressions_ops.adam` (below):

`expressions_ops.adam`: / is real division and div integer division, the conditional ?:, bitwise | & xor shl, ++ as an expression, and an explicit cast where a value could be lost.

```adam
module exe expressions_ops;

var
  GA: int32;
  GB: int32;
  GFlags: uint32;
  GWide: int64;
  GSmall: int8;

begin
  GA := 7;
  GB := 2;
  println("{} {} {}", GA / GB, GA div GB, GA mod GB);
  println("{}", GA > GB ? "more" : "less");
  GFlags := 0b0101 | 0b0010;
  println("{} {}", GFlags, GFlags & 1 = 1);
  println("{} {}", 5 xor 3, 1 shl 4);
  GA++;
  println("{}", GA);
  GWide := GA;
  GSmall := int8(GWide * 10 - 10);
  println("{}", GSmall);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
3.5 3 1
more
7 true
6 16
8
70
```

- `and`, `or`, `not` join bools; `&`, `|`, `xor`, `~`, `shl`, `shr` work on bits.
- `/` gives a float64 whatever its sides are. `div` and `mod` are for whole numbers.
- A conversion that could lose anything, int64 to float64 included, is written: `float64(LCount)`.
- `X in [1, 5..9]` tests membership. `C ? A : B` chooses. `A < B < C` is not an expression.

## Branches and loops

Loops, `match` and `defer`, in `statements_loops.adam` (below):

`statements_loops.adam`: for with skip and leave, while, repeat, for downto, match on ranges and on a string, and defer running last first.

```adam
module exe statements_loops;

// A grade for a score
func Grade(const AScore: int32): string;
var
  LGrade: string;
begin
  match AScore of
    90..100:
      LGrade := "A";
    75..89:
      LGrade := "B";
  else
    LGrade := "C";
  end;
  return LGrade;
end;

// defer runs when its block ends, the last one first
func Steps();
begin
  defer println("deferred 1");
  defer println("deferred 2");
  println("body");
end;

var
  GI: int64;
  GTotal: int64;
  GWord: string;
  GLine: string;

begin
  GTotal := 0;
  for GI := 1 to 10 do
    if GI mod 2 = 0 then
      skip;
    end;
    if GI > 7 then
      leave;
    end;
    GTotal += GI;
  end;
  println("odd sum below 8: {}", GTotal);
  GI := 3;
  while GI > 0 do
    GI -= 1;
  end;
  repeat
    GI += 2;
  until GI >= 5;
  println("repeat stopped at {}", GI);
  GLine := "";
  for GI := 3 downto 1 do
    if GI < 3 then
      GLine := GLine + " ";
    end;
    GLine := GLine + FormatStr("{}", GI);
  end;
  println("{}", GLine);
  println("{} {} {}", Grade(95), Grade(80), Grade(10));
  GWord := "stop";
  match GWord of
    "go":
      println("going");
    "stop":
      println("stopping");
  end;
  Steps();
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
odd sum below 8: 16
repeat stopped at 6
3 2 1
A B C
stopping
body
deferred 2
deferred 1
```

- `for X in LList do` walks an array, a string, a set, a sequence, a `List` or a `Set`, and a `Map`'s keys. An object of
  yours joins in with `const method Each()` that gives one of these. A list of `own` is walked by its index.
- `match` takes values, ranges, lists and strings, and never falls through.
- `defer` runs its statement when the block it stands in ends.

## Errors

A routine that can fail in an ordinary way gives a `bool` and a `var` result, as the library does.
`raise` is for what should not happen. A `guard` catches it, in `statements_guard.adam` (below):

`statements_guard.adam`: a raise leaves the guard's body for its except, excmsg() gives the message, and finally runs on the way out.

```adam
module exe statements_guard;

// AValue, when it is not negative
func Checked(const AValue: int32): int32;
begin
  if AValue < 0 then
    raise("negative value");
  end;
  return AValue;
end;

begin
  guard
    println("{}", Checked(4));
    println("{}", Checked(-1));
    println("not reached");
  except
    println("caught: {}", excmsg());
  finally
    println("finally runs");
  end;
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
4
caught: negative value
finally runs
```

`raisecode(2, "text")` raises with a code, read back by `exccode()`. An exception nobody catches ends
the program with exit code 1 and prints its text.

## Objects

An object has fields and methods, may extend another, and may implement an interface. A method is
replaced only when it is `virtual`; the replacement says `override`. In `objects_virtual.adam` (below):

`objects_virtual.adam`: objects with a virtual method, two kinds that override it, and one routine that takes any of them through a ref to the base.

```adam
module exe objects_virtual;

type
  Shape = object
    Title: string;

    virtual method Area(): int64;
    begin
      return 0;
    end;

    // The call through self reaches the object's own kind
    method Describe();
    begin
      println("{} has area {}", self.Title, self.Area());
    end;
  end;

  Square = object(Shape)
    Side: int64;

    override method Area(): int64;
    begin
      return self.Side * self.Side;
    end;
  end;

  Rectangle = object(Shape)
    Width: int64;
    Height: int64;

    override method Area(): int64;
    begin
      return self.Width * self.Height;
    end;
  end;

// Any shape, reached through a ref to the base
func Show(const AShape: ref Shape);
begin
  AShape.Describe();
end;

var
  GSquare: ref Square;
  GRect: ref Rectangle;

begin
  GSquare := ref Square;
  GSquare.Title := "square";
  GSquare.Side := 3;
  GRect := ref Rectangle;
  GRect.Title := "rectangle";
  GRect.Width := 4;
  GRect.Height := 5;
  Show(GSquare);
  Show(GRect);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
square has area 9
rectangle has area 20
```

- `property`, `read`, `write` and `hidden` control access; `static method` needs no object;
  `const method` changes nothing.
- `abstract` leaves a method to the kinds below it. `final` ends the overriding.
- `parent.Go()` runs the replaced method. `embed` puts another type's members into this one.
- `operator` gives a type its own `+`, `=` and so on. `extend T .. end;` adds methods,
  properties and operators to a type declared elsewhere.
- `X is Dog` asks for the real type and `X as Dog` converts, raising when it is not one.
- Among overloads a call takes the best fit: the exact type first, then the nearest parent. With no
  best one it is refused (SM0403): write a cast to say which you mean.

Objects on the heap, and when they end: [ownership.md](ownership.md).

## Small built-ins worth knowing

`print` writes with no line end, `eprintln` writes to the error output. `nameof(Color.Red)` is `"Red"`.
`popcount`, `leadingzeros`, `trailingzeros` and `byteswap` work on bits. `hash` gives a number for any
value, the same on every run. `utf8` turns a `wstring` into a `string`. All: [builtins.md](builtins.md).

## Generics

Types and routines take type parameters, checked for each use, in `generics_basics.adam` (below):

`generics_basics.adam`: a generic record, a generic object and a generic routine whose type argument is named or inferred from its arguments.

```adam
module exe generics_basics;

type
  Pair<K, V> = record
    Key: K;
    Value: V;
  end;

  Stack<T> = object
    hidden FItems: array of T;

    // AItem on top
    method Push(const AItem: T);
    begin
      setlength(self.FItems, len(self.FItems) + 1);
      self.FItems[len(self.FItems) - 1] := AItem;
    end;

    // The top item, taken off
    method Pop(): T;
    var
      LItem: T;
    begin
      LItem := self.FItems[len(self.FItems) - 1];
      setlength(self.FItems, len(self.FItems) - 1);
      return LItem;
    end;
  end;

// The larger of A and B
func Max<T>(const A: T; const B: T): T;
begin
  if A > B then
    return A;
  end;
  return B;
end;

var
  GPair: Pair<string, int32>;
  GStack: Stack<string>;

begin
  GPair := Pair<string, int32>(Key: "answer", Value: 42);
  println("{} = {}", GPair.Key, GPair.Value);
  println("{} {}", Max(3, 7), Max<float64>(2.5, 1.5));
  GStack.Push("first");
  GStack.Push("second");
  println("{}", GStack.Pop());
  println("{}", GStack.Pop());
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
answer = 42
7 2.5
second
first
```

A result type of `auto` is the type of the first `return`.

## Literals

Numbers, text and comments, in `lexical_literals.adam` (below):

`lexical_literals.adam`: integer literals in decimal, hex and binary with digit separators, float literals, a raw string, a char and the three kinds of comment.

```adam
module exe lexical_literals;

const
  MILLION: int64 = 1'000'000;
  MASK: uint32 = 0xFF'00;
  BITS: uint8 = 0b1010;
  HALF: float64 = .5;
  /// A raw string: nothing in it is an escape
  FOLDER: string = R"x(C:\no\escapes\here)x";

var
  GLetter: char;

begin
  // a line comment
  GLetter := 'A'; /* a block comment */
  println("{} {} {}", MILLION, MASK, BITS);
  println("{} {}", HALF, 1.5e3);
  println("{}", FOLDER);
  println("{} {}", len("four"), GLetter);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
1000000 65280 10
0.5 1500
C:\no\escapes\here
4 A
```

<!-- Written for Adam 0.7.0. Generated: an edit here is lost at the next release. -->

# Closures, sequences, reflection, compile-time code

None of this is needed for ordinary programs.

## Closures

A `ref func` value holds a routine and the variables it uses: `closures_basics.adam` (below)

`closures_basics.adam`: a func literal captures its routine's locals by reference, so each counter keeps its own count; a closure is passed to a routine as a ref func value.

```adam
module exe closures_basics;

type
  Counter = ref func(): int64;

  Transform = ref func(const AValue: int64): int64;

// A counter of its own: every call gives the next number
func MakeCounter(): Counter;
var
  LCount: int64;
begin
  LCount := 0;
  return func(): int64
  begin
    LCount := LCount + 1;
    return LCount;
  end;
end;

// AFn applied to every value of AValues
func MapAll(const AValues: array of int64; const AFn: Transform): array of int64;
var
  LOut: array of int64;
  LI: int64;
begin
  setlength(LOut, len(AValues));
  for LI := 0 to len(AValues) - 1 do
    LOut[LI] := AFn(AValues[LI]);
  end;
  return LOut;
end;

// Scales by a factor the literal captures
func Scaled(): array of int64;
var
  LFactor: int64;
begin
  LFactor := 10;
  return MapAll([1, 2, 3], func(const AValue: int64): int64
  begin
    return AValue * LFactor;
  end);
end;

var
  GNext: Counter;
  GOther: Counter;
  GFirst: int64;
  GSecond: int64;
  GScaled: array of int64;

begin
  GNext := MakeCounter();
  GOther := MakeCounter();
  GFirst := GNext();
  GSecond := GNext();
  println("{} {} {}", GFirst, GSecond, GOther());
  GScaled := Scaled();
  println("{} {} {}", GScaled[0], GScaled[1], GScaled[2]);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
1 2 1
10 20 30
```

A plain `func` type holds a routine with no variables, which is what C can call.

Closures made in one loop share the loop's variable: each sees its last value. Make each in a routine of
its own, which takes the value as a parameter.

## Any number of values

A routine or a method ending in `...` takes any number of values and asks each what it is: `objects_varargs.adam` (below)

`objects_varargs.adam`: a method that takes any number of values, each read by what it is.

```adam
module exe objects_varargs;

type
  Diary = object
    FLines: int32;

    method Note(const ATitle: string; ...);
    var
      LI: int32;
    begin
      self.FLines++;
      print("{} {}:", self.FLines, ATitle);
      for LI := 0 to varargs.count - 1 do
        match varargs.kind(LI) of
          VarKind.Int32: print(" {}", varargs.get(LI, int32));
          VarKind.Float64: print(" {}", varargs.get(LI, float64));
          VarKind.String: print(" '{}'", varargs.get(LI, string));
        else
          print(" ?");
        end;
      end;
      println("");
    end;
  end;

var
  GDiary: Diary;

begin
  GDiary.Note("weather", "snow", -4);
  GDiary.Note("walked", 6.5);
  GDiary.Note("nothing else");
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
1 weather: 'snow' -4
2 walked: 6.5
3 nothing else:
```

## Sequences

A routine that gives its values one at a time with `yield`: `statements_sequences.adam` (below)

`statements_sequences.adam`: a routine whose result is a sequence yields its values one at a time, and for .. in takes them as they come.

```adam
module exe statements_sequences;

// The first ACount squares, made one at a time
func Squares(const ACount: int32): sequence of int32;
var
  LI: int32;
begin
  for LI := 1 to ACount do
    yield LI * LI;
  end;
end;

var
  GValue: int32;

begin
  for GValue in Squares(5) do
    println("{}", GValue);
  end;
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
1
4
9
16
25
```

`pull(LItems, LValue)` takes one value at a time by hand. `yield from` hands on another sequence:
`sequences_from.adam` (below)

`sequences_from.adam`: one sequence that hands on the values of another.

```adam
module exe sequences_from;

func Countdown(const AFrom: int32): sequence of int32;
var
  LI: int32;
begin
  for LI := AFrom downto 1 do
    yield LI;
  end;
end;

func Launch(): sequence of int32;
begin
  yield from Countdown(3);
  yield 0;
end;

var
  GI: int32;

begin
  for GI in Launch() do
    print("{} ", GI);
  end;
  println("lift-off");
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
3 2 1 0 lift-off
```

## Reflection

`.` uses a thing and `::` asks about it. The answers are constants, worked out while compiling. One
routine for every record: `reflection_loop.adam` (below)

`reflection_loop.adam`: one routine for every record: it walks the fields of the type it is given and treats each by its type.

```adam
module exe reflection_loop;

type
  Player = record
    Name: string;
    Lives: int32;
    Ready: bool;
  end;

// The branch that fits a field's type is the only one compiled for it: `:= ""` never meets a
// number
func Reset<T>(var AValue: T);
begin
  for F in T::fields do
    if F::type is string then
      AValue.(F) := "";
    else
      if F::kind = TypeKind.Integer then
        AValue.(F) := 0;
      end;
    end;
  end;
end;

func Describe<T>();
begin
  for F in T::fields do
    if F::type is string then
      println("{} is text", F::name);
      skip;
    end;
    if F::kind = TypeKind.Integer then
      println("{} is a number", F::name);
    else
      println("{} is something else", F::name);
    end;
  end;
end;

var
  LPlayer: Player;

begin
  LPlayer.Name := "Ann";
  LPlayer.Lives := 3;
  Reset(LPlayer);
  println("reset: \"{}\" {} {}", LPlayer.Name, LPlayer.Lives, LPlayer.Ready);
  Describe<Player>();
  println("{} fields, the first is {}", Player::fields.count, Player::fields[0]::name);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
reset: "" 0 false
Name is text
Lives is a number
Ready is something else
3 fields, the first is Name
```

- `T::fields`, `T::methods`, `T::values` are lists to loop over; `X.(F)` is the field F of X.
- `T::name`, `T::kind`, `T::size` are single answers, and `F::doc` is the text of its `///` comment.
  All of them: [builtins.md](builtins.md).
- While the program runs, `X::dynamic`, `T::runtime` and `FindType` (of `System.Reflection`) find types,
  fields and methods by name. A type is found by name only if the program asked for it.

There is no Delphi RTTI here, and no `TypeInfo(T)` call: use the forms above.

## Compile-time code

`meta(..)` runs an ordinary routine while compiling and puts its value in the program: `meta_table.adam` (below)

`meta_table.adam`: `meta(..)` runs a routine while the program compiles and puts its value in the program: a table filled by a loop, a color read from its text.

```adam
module exe meta_table;

type
  Squares = array[0..9] of int32;

  RGB = record
    Red: uint8;
    Green: uint8;
    Blue: uint8;
  end;

// An ordinary routine: the compiler runs it for the table, the program calls it too
func Square(const AValue: int32): int32;
begin
  return AValue * AValue;
end;

// A `meta func` runs only in the compiler; nothing of it is in the program
meta func MakeSquares(): Squares;
var
  LSquares: Squares;
  LI: int32;
begin
  for LI := 0 to 9 do
    LSquares[LI] := Square(LI);
  end;
  return LSquares;
end;

// The value of one hex digit; anything else stops the compile, or raises in the program
func Digit(const AChar: char): uint8;
begin
  if (AChar >= '0') and (AChar <= '9') then
    return uint8(uint8(AChar) - uint8('0'));
  end;
  if (AChar >= 'a') and (AChar <= 'f') then
    return uint8(uint8(AChar) - uint8('a') + 10);
  end;
  raise("no hex digit");
end;

// "#rrggbb" as a color
func ParseColor(const AText: string): RGB;
var
  LColor: RGB;
begin
  LColor.Red := uint8(Digit(AText[1]) * 16 + Digit(AText[2]));
  LColor.Green := uint8(Digit(AText[3]) * 16 + Digit(AText[4]));
  LColor.Blue := uint8(Digit(AText[5]) * 16 + Digit(AText[6]));
  return LColor;
end;

const
  SQUARES: Squares = meta(MakeSquares());
  ORANGE: RGB = meta(ParseColor("#ffa500"));

begin
  println("9 squared is {}", SQUARES[9]);
  println("orange is {} {} {}", ORANGE.Red, ORANGE.Green, ORANGE.Blue);
  println("7 squared is {}", Square(7));
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
9 squared is 81
orange is 255 165 0
7 squared is 49
```

- `meta if` keeps one part of the code, `meta for` writes its body once for each entry.
- An attribute, `@Range(Min: 0, Max: 100)` before a field, is a record that `::attributes` reads.
- `quote` holds code as a value, `emit` puts it in the program and `splice` fills a hole in it.
  Reach for these last.

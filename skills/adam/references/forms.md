<!-- Written for Adam 0.9.0. Generated: an edit here is lost at the next release. -->

# Less common forms, each in a program

Look here when you need one of them; ordinary programs do without. Every program below is checked by the compiler.

| Form | What for |
| --- | --- |
| `initialize`, `finalize` | what a unit does before the program starts and after it ends |
| `forward` | two routines that call each other |
| `overlay`, `packed`, `align` | bytes laid out as a file or a C library has them |
| `clong`, `culong`, `wchar`, `wstring` | C's `long` and Windows text |
| `threadstatic` | a variable each thread has for itself |
| `extend`, `embed` | methods, properties and operators for a type that is not yours; one object inside another |
| `abstract`, `final`, `parent` | a method the kinds below must write; a type or method that ends there; the one above |
| `invariant` | what is always true of an object |
| `auto`, `emit`, `quote`, `splice` | types and code worked out while compiling |
| `inline`, `noreturn`, `cpplink` | hints and names for the compiler and the linker |
| `trylock` | go on when a lock is taken |
| `when` | a test that needs what a machine may lack |

## Units and routines

`modules_lifecycle.adam` (below)

`modules_lifecycle.adam`: initialize and finalize: when a module's setup and teardown code runs.

```adam
module exe modules_lifecycle;

@addmodulepath "$P:res/examples/language/modules/units";

// Logbook has its own initialize / finalize (units\Logbook.adam)
import Logbook;

// The exe's setup: runs after every imported unit's initialize
initialize
begin
  println("modules_lifecycle: initialize");
end;

// The exe's teardown: runs first at the end, before the units' finalize
finalize
begin
  println("modules_lifecycle: finalize");
end;

// The body runs between the two
begin
  println("body starts");
  Logbook.Write("first entry");
  Logbook.Write("second entry");
  println("body ends");
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
Logbook: initialize (runs before the exe's initialize)
modules_lifecycle: initialize
body starts
  log 1: first entry
  log 2: second entry
body ends
modules_lifecycle: finalize
Logbook: finalize, 2 entries written
```

`declarations_forward.adam` (below)

`declarations_forward.adam`: forward declares a routine ahead of its body, so two routines can call each other; two routines of one name are overloads when their parameter types differ.

```adam
module exe declarations_forward;

forward func IsOdd(const AValue: int64): bool;

// True when AValue is even
func IsEven(const AValue: int64): bool;
begin
  if AValue = 0 then
    return true;
  end;
  return IsOdd(AValue - 1);
end;

// True when AValue is odd
func IsOdd(const AValue: int64): bool;
begin
  if AValue = 0 then
    return false;
  end;
  return IsEven(AValue - 1);
end;

// An integer in words
func Show(const AValue: int64): string;
begin
  return FormatStr("int64 {}", AValue);
end;

// A string in words
func Show(const AValue: string): string;
begin
  return FormatStr("string {}", AValue);
end;

begin
  println("7 is odd: {}", IsOdd(7));
  println("{}", Show(42));
  println("{}", Show("hi"));
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
7 is odd: true
int64 42
string hi
```

`types_less_common.adam` (below)

`types_less_common.adam`: forms met now and then: C's sized-by-target integer, a UTF-16 character, a routine that never returns, a type nothing derives from.

```adam
module exe types_less_common;

type
  // Nothing may derive from a final object
  Gate = final object
    FOpen: bool;

    const method Say(): string;
    begin
      return self.FOpen ? "open" : "shut";
    end;
  end;

var
  GCount: culong;
  GLetter: wchar;
  GGate: Gate;

// The compiler knows that nothing after a call of it runs
func Refuse(const AWhy: string); noreturn;
begin
  raise(AWhy);
end;

func Half(const AValue: int32): int32;
begin
  if AValue mod 2 = 0 then
    return AValue div 2;
  end;
  Refuse("an odd number");
end;

begin
  GCount := culong(40);
  GLetter := wchar(65);
  println("{} {} {}", GCount, uint32(GLetter), GGate.Say());
  guard
    println("{}", Half(8));
    println("{}", Half(7));
  except
    println("refused: {}", excmsg());
  end;
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
40 65 shut
4
refused: an odd number
```

`from_c_macros.adam` (below)

`from_c_macros.adam`: what stands where C has macros: a typed constant, a generic inline routine, a symbol, a check while compiling, and the line of the caller as a default parameter.

```adam
module exe from_c_macros;

@define TRACE

// #define LIMIT 16
const
  LIMIT: int32 = 16;

// #define LARGER(a, b) ((a) > (b) ? (a) : (b)), each argument read once
func Larger<T>(const A: T; const B: T): T; inline;
begin
  return A > B ? A : B;
end;

// #define NOTE(text) note(text, __LINE__)
func Note(const AText: string; const ALine: int32 = sourceline());
begin
  println("line {}: {}", ALine, AText);
end;

begin
  // static_assert(sizeof(void *) == 8)
  meta if size(ptr) <> 8 then
    @message error "a 64-bit target is needed";
  end;
  println("room for {}", LIMIT);
  println("larger: {} {}", Larger(3, 7), Larger(2.5, 1.5));
  Note("low on paper");
@ifdef TRACE
  println("tracing");
@endif
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
room for 16
larger: 7 2.5
line 54: low on paper
tracing
```

`linkage_variadics.adam` (below)

`linkage_variadics.adam`: variadic routines written in Adam, under each linkage.

```adam
module exe linkage_variadics;

// System.Runtime: VarKind, the type a pack argument travels with
import System.Runtime, System.SysUtils;

// C's int vsnprintf(char *buffer, size_t size, const char *format, va_list args)
@ifdef TARGET_X86_64_LINUX_GNU
func clink vsnprintf(const ABuffer: ptr; const ASize: uint64; const AFormat: ptr to const char;
  const AArgs: ptr): int32; external "c";
@else
func clink vsnprintf(const ABuffer: ptr; const ASize: uint64; const AFormat: ptr to const char;
  const AArgs: ptr): int32; external "msvcrt" name "_vsnprintf";
@endif

// C's way: the caller says how many int32 arguments follow
func clink SumC(const ACount: int32; ...): int64;
var
  LSum: int64;
  LI: int32;
begin
  LSum := 0;
  for LI := 1 to ACount do
    LSum := LSum + int64(varargs.next(int32));
  end;
  return LSum;
end;

// A C-style formatter: its own arguments handed on to vsnprintf as a va_list
func clink Format(const ABuffer: ptr; const AFormat: ptr to const char; ...): int32;
begin
  return vsnprintf(ABuffer, 64, AFormat, varargs.clist());
end;

// Adam's way: the pack knows its count and every argument's type
func cpplink Inspect(...);
var
  LI: int32;
  LLine: string;
  LCopy: varargs;
begin
  LLine := IntToStr(varargs.count) + " arguments:";
  for LI := 0 to varargs.count - 1 do
    if LI > 0 then
      LLine := LLine + ",";
    end;
    // kind says what the argument is; get reads it as that type
    match varargs.kind(LI) of
      VarKind.Int32: LLine := LLine + " " + IntToStr(varargs.get(LI, int32)) + " is an int32";
      VarKind.String: LLine := LLine + " \"" + varargs.get(LI, string) + "\" is a string";
      VarKind.Float64: LLine := LLine + " " + FloatToStr(varargs.get(LI, float64)) + " is a float64";
      VarKind.Bool: LLine := LLine + " " + BoolToStr(varargs.get(LI, bool)) + " is a bool";
    else
      LLine := LLine + " something else";
    end;
  end;
  println(LLine);

  // next moves a cursor; reset puts it back on the first argument
  varargs.next(int32);
  varargs.reset();
  println("read again after reset: {}", varargs.next(int32));

  // copy: an independent pack, kept in a local of type varargs
  LCopy := varargs.copy();
  println("a copy counts {}", LCopy.count);
end;

var
  LBuffer: array[0..63] of char;

begin
  println("clink sum of 3: {}", SumC(3, 10, 20, 30));
  Format(addr of LBuffer[0], "[%d %s]", 7, "ab");
  println("vsnprintf: {}", StringFromC(addr of LBuffer[0]));
  Inspect(1, "two", 3.5, true);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
clink sum of 3: 60
vsnprintf: [7 ab]
4 arguments: 1 is an int32, "two" is a string, 3.5 is a float64, true is a bool
read again after reset: 1
a copy counts 4
```

`declarations_vars.adam` (below)

`declarations_vars.adam`: constants, module variables, local variables and per-thread variables.

```adam
module exe declarations_vars;

// Constants: the type is always written
const
  LIMIT: int64 = 3;
  GREETING: string = "hello";
  RATE: float64 = 0.5;

// Module variables: no initializer, they start at zero
var
  GCount: int64;
  GReady: bool;
  GName: string;

// One copy per thread, starting at its initializer
threadstatic
  GHits: int64 = 100;

// A routine's own (local) variables are declared in its var section
func CountUp(): int64;
var
  LIndex: int64;
  LTotal: int64;
begin
  LTotal := 0;
  for LIndex := 1 to LIMIT do
    LTotal := LTotal + 1;
  end;
  return LTotal;
end;

begin
  println("module variables start at zero: {} {} [{}]", GCount, GReady, GName);
  println("LIMIT {}, GREETING {}, RATE {}", LIMIT, GREETING, RATE);
  println("counted to {}", CountUp());
  println("this thread's GHits starts at {}", GHits);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
module variables start at zero: 0 false []
LIMIT 3, GREETING hello, RATE 0.5
counted to 3
this thread's GHits starts at 100
```

`declarations_params.adam` (below)

`declarations_params.adam`: the parameter modes: by value, const, var and literal.

```adam
module exe declarations_params;

const
  BASE: int64 = 2;

// By value: AValue is this routine's own copy
func ChangeCopy(AValue: int64);
begin
  AValue := AValue + 1;
  println("by value: inside {}, caller still 10", AValue);
end;

// const: read only; `AValue := 0;` here would not compile
func Doubled(const AValue: int64): int64;
begin
  return AValue * 2;
end;

// var: AValue IS the caller's variable
func Increment(var AValue: int64);
begin
  AValue := AValue + 1;
end;

// literal: only a constant expression is accepted at the call
func Tag(literal ATag: int64);
begin
  println("literal: tag {}", ATag);
end;

var
  GNumber: int64;

begin
  GNumber := 10;

  ChangeCopy(GNumber);
  println("const: {} doubled is {}", GNumber, Doubled(GNumber));

  Increment(GNumber);
  println("var: caller now {}", GNumber);

  // BASE + 3 is folded by the compiler, so it is a constant expression.
  // Tag(GNumber) would be an error: a variable is not a constant.
  Tag(BASE + 3);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
by value: inside 11, caller still 10
const: 10 doubled is 20
var: caller now 11
literal: tag 5
```

## Data

`types_builtin.adam` (below)

`types_builtin.adam`: the builtin types and their sizes.

```adam
module exe types_builtin;

var
  GByte: uint8;
  GSmall: int8;
  GFlag: bool;
  GLetter: char;
  GReal: float64;

begin
  // size(T): the size of a type in bytes
  println("int8 {}, int16 {}, int32 {}, int64 {}", size(int8), size(int16), size(int32), size(int64));
  println("uint8 {}, uint64 {}", size(uint8), size(uint64));
  println("float32 {}, float64 {}", size(float32), size(float64));
  println("bool {}, char {}, ptr {}", size(bool), size(char), size(ptr));

  // C's long: its size is the target's
  println("clong {}", size(clong));

  // A value of a few of them: the extremes of uint8 and int8
  GByte := 255;
  GSmall := -128;
  GFlag := true;
  GLetter := 'X';
  GReal := 3.5;
  println("{} {} {} {} {}", GByte, GSmall, GFlag, GLetter, GReal);
end.
```

Output on x86_64-windows-gnu:

```text
int8 1, int16 2, int32 4, int64 8
uint8 1, uint64 8
float32 4, float64 8
bool 1, char 1, ptr 8
clong 4
255 -128 true X 3.5
```

Output on x86_64-linux-gnu:

```text
int8 1, int16 2, int32 4, int64 8
uint8 1, uint64 8
float32 4, float64 8
bool 1, char 1, ptr 8
clong 8
255 -128 true X 3.5
```

`types_layout.adam` (below)

`types_layout.adam`: bytes laid out by hand: fields that share one place, and a record with no gaps, as a file or a C library may have it.

```adam
module exe types_layout;

type
  // One place read in two ways (C's union)
  Word = overlay
    Whole: uint32;
    Low: uint16;
  end;

  // No gap between the fields
  Header = record packed
    Kind: uint8;
    Length: uint16;
  end;

  Plain = record
    Kind: uint8;
    Length: uint16;
  end;

var
  GWord: Word;

begin
  GWord.Whole := 0x12345678;
  println("{:x}", GWord.Low);
  println("{} bytes, {} with a gap", size(Header), size(Plain));
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
5678
3 bytes, 4 with a gap
```

`expressions_logic.adam` (below)

`expressions_logic.adam`: logical and bitwise operators, the conditional ?: and where `&` and `|` bind.

```adam
module exe expressions_logic;

// Prints that it ran, then says if AN is above zero
func IsPositive(const AN: int32): bool;
begin
  println("check {}", AN);
  return AN > 0;
end;

// A ?: chain: negative, zero or positive
func Sign(const AN: int32): string;
begin
  return AN < 0 ? "negative" : AN = 0 ? "zero" : "positive";
end;

var
  GYes: bool;
  GNo: bool;
  GN: int32;
  GFlags: uint32;

begin
  GYes := true;
  GNo := false;
  println("and: {} {}, or: {}, not: {}", GYes and GYes, GYes and GNo, GNo or GYes, not GYes);

  // `and` stops at a false left side: `GN < 10` is not evaluated after it
  GN := 0;
  if IsPositive(GN) and (GN < 10) then
    println("{} is positive and small", GN);
  else
    println("{} is not positive", GN);
  end;
  GN := 5;
  if IsPositive(GN) and (GN < 10) then
    println("{} is positive and small", GN);
  end;

  // Bitwise operators on 0b0101 (5) and 0b0110 (6)
  GFlags := 0b0101;
  println("& {}, | {}, xor {}, ~ {}", GFlags & 0b0110, GFlags | 0b0110, GFlags xor 0b0110, ~GFlags);
  println("1 shl 4 = {}, 256 shr 4 = {}", 1 shl 4, 256 shr 4);

  // A format spec prints the bits in hex
  println("hex {:x}", 255);

  // `&` binds tighter than `=`: this is (GFlags & 1) = 1
  println("bit 0 of 5 is set: {}", GFlags & 1 = 1);

  // `xor` of two bools is a logical xor
  println("bool xor: {} {}", GYes xor GNo, GYes xor GYes);

  // ?: chains right to left
  println("-3 is {}", Sign(-3));
  println("0 is {}", Sign(0));
  println("8 is {}", Sign(8));

  // No chained comparison: join the two with `and`
  GN := 5;
  print("in range: {} ", (0 < GN) and (GN < 10));
  GN := 12;
  println("{}", (0 < GN) and (GN < 10));
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
and: true false, or: true, not: false
check 0
0 is not positive
check 5
5 is positive and small
& 4, | 7, xor 3, ~ 4294967290
1 shl 4 = 16, 256 shr 4 = 16
hex ff
bit 0 of 5 is set: true
bool xor: true false
-3 is negative
0 is zero
8 is positive
in range: true false
```

`lexical_strings.adam` (below)

`lexical_strings.adam`: string and character literals: escapes, raw strings, joined literals, chars and wide text.

```adam
module exe lexical_strings;

const
  // A raw string: the backslashes and quotes are taken literally
  FOLDER: string = R"x(C:\temp\new "as is")x";

  // Three literals side by side are one string
  JOINED: string = "one " "two " "three";

var
  GLetter: char;
  GWide: wstring;

begin
  // Escapes inside an ordinary string
  println("quote \" backslash \\ hex \x41");
  println("unicode \u00E9 alpha \N{GREEK SMALL LETTER ALPHA}");

  println("raw: {}", FOLDER);
  println("joined: {}", JOINED);

  // A char literal; and the same kind of literal made wide by its target
  GLetter := 'Z';
  GWide := "hello";
  println("char {}, wide text has {} characters", GLetter, len(GWide));

  // Doubled braces print one brace each
  println("braces: {{}}");
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
quote " backslash \ hex A
unicode é alpha α
raw: C:\temp\new "as is"
joined: one two three
char Z, wide text has 5 characters
braces: {}
```

`directives_const.adam` (below)

`directives_const.adam`: a directive may name a constant declared below it, and takes the constant's name, never an expression: the path is built in the const block and @addresdata names the result.

```adam
module exe directives_const;

// the prologue stands above every declaration, yet it may name NOTES_PATH below
@addresdata "notes" NOTES_PATH;

import System.ResData;

const
  RUNTIME_DIR: string = "$P:res/runtime/";
  // the expression lives here; the directive takes only its name
  NOTES_PATH: string = RUNTIME_DIR + "System.Runtime.adam";

begin
  println("has notes {}", HasResData("notes"));
  println("notes filled {}", FindResData("notes").Size > 0);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
has notes true
notes filled true
```

`reflection_questions.adam` (below)

`reflection_questions.adam`: what `::` asks while the program compiles.

```adam
module exe reflection_questions;

type
  Color = choices(Red, Green, Blue);
  Four = array[0..3] of int32;

  Player = record
    Name: string;
    /// Points left, 0 is dead
    Health: int32;
  end;

  Boss = record(Player)
    // As wide as the field it is about, whatever that becomes
    HealthPerPhase: Player.Health::type;
  end;

var
  GRolls: int32;
  LName: string;
  LSame: Four::element;

func Roll(const ASides: int32): int32;
begin
  GRolls := GRolls + 1;
  return ASides;
end;

begin
  println("{}: {}, {} bytes, aligned to {}", Player::name, Player::kind, Player::size, Player::align);
  println("{}: {} at offset {}, field {}", Player.Health::name, Player.Health::type, Player.Health::offset,
    Player.Health::index);
  println("\"{}\"", Player.Health::doc);
  println("Four holds {}, LName holds {}", Four::element, LName::element);
  println("{} extends {}", Boss::name, Boss::parent);
  println("Roll gives {}, asked {} times", Roll(6)::type, GRolls);
  println("a string? {}, an int32? {}", LSame::type is string, LSame::type is int32);
  println("{} is value {} of {}", Color.Red::name, Color.Red::index, Color::values.count);
  println("Roll takes {}, the first is {}", Roll::params.count, Roll::params[0]::name);
  println("module {}", Player::fullname);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
Player: Record, 16 bytes, aligned to 8
Health: int32 at offset 8, field 1
"Points left, 0 is dead"
Four holds int32, LName holds char
Boss extends Player
Roll gives int32, asked 0 times
a string? false, an int32? true
Red is value 0 of 3
Roll takes 1, the first is ASides
module reflection_questions.Player
```

## Objects

`from_c_classes.adam` (below)

`from_c_classes.adam`: a class hierarchy for a C++ reader: an abstract method, two overrides and a list that owns its objects.

```adam
module exe from_c_classes;

import System.Collections;

type
  Shape = object
    virtual const method Area(): float64; abstract;
    virtual const method Title(): string; abstract;
  end;

  Square = object(Shape)
    hidden FSide: float64;

    init(const ASide: float64);
    begin
      self.FSide := ASide;
    end;

    override const method Area(): float64;
    begin
      return self.FSide * self.FSide;
    end;

    override const method Title(): string;
    begin
      return "square";
    end;
  end;

  Circle = object(Shape)
    hidden FRadius: float64;

    init(const ARadius: float64);
    begin
      self.FRadius := ARadius;
    end;

    override const method Area(): float64;
    begin
      return 3.14159 * self.FRadius * self.FRadius;
    end;

    override const method Title(): string;
    begin
      return "circle";
    end;
  end;

var
  GShapes: List<own Shape>;
  GI: int64;

begin
  GShapes.Add(own Square(3.0));
  GShapes.Add(own Circle(1.0));
  for GI := 0 to GShapes.Count - 1 do
    println("{}: {:.2f}", GShapes[GI].Title(), GShapes[GI].Area());
  end;
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
square: 9.00
circle: 3.14
```

`objects_extend.adam` (below)

`objects_extend.adam`: a method added to a type from outside its declaration, for a type that is not yours to change.

```adam
module exe objects_extend;

type
  Square = object
    FSide: int32;
  end;

extend Square
  const method Perimeter(): int32;
  begin
    return self.FSide * 4;
  end;
end;

var
  GSquare: Square;

begin
  GSquare.FSide := 3;
  println("{}", GSquare.Perimeter());
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
12
```

`objects_embed.adam` (below)

`objects_embed.adam`: an object built from other types with `embed`: their members are reached as the object's own, and copying it copies them.

```adam
module exe objects_embed;

type
  Position = record
    X: int64;
    Y: int64;
  end;

  Health = object
    hidden FHit: int64;

    init();
    begin
      self.FHit := 10;
    end;

    property HP: int64 read FHit;

    method Damage(const AAmount: int64);
    begin
      self.FHit := self.FHit - AAmount;
      if self.FHit < 0 then
        self.FHit := 0;
      end;
    end;
  end;

  Player = object
    embed Pos: Position;
    embed Life: Health;
  end;

var
  GHero: Player;
  GCopy: Player;

begin
  // HP is Life.HP, X is Pos.X: the embeds' members, reached as the player's own
  GHero.X := 3;
  println("hp {} at {}", GHero.HP, GHero.X);
  GHero.Damage(4);
  // The copy's Health is its own
  GCopy := GHero;
  GCopy.Damage(9);
  println("hp {}, copy hp {}", GHero.HP, GCopy.HP);
  // The embed named itself
  println("pos.x {}", GHero.Pos.X);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
hp 10 at 3
hp 6, copy hp 0
pos.x 3
```

`objects_interfaces.adam` (below)

`objects_interfaces.adam`: interfaces, objects that implement them, and testing an object's kind with `is` / `as`.

```adam
module exe objects_interfaces;

type
  // Anything with an area
  Shape = interface
    const method Area(): int64;
  end;

  Square = object implements Shape
    Side: int64;

    virtual const method Area(): int64;
    begin
      return self.Side * self.Side;
    end;
  end;

  Rect = object implements Shape
    Width: int64;
    Height: int64;

    virtual const method Area(): int64;
    begin
      return self.Width * self.Height;
    end;
  end;

  // Polymorphic: its virtual method makes `is` / `as` possible on it
  Card = object
    Title: string;

    virtual method Kind(): string;
    begin
      return "card";
    end;
  end;

  // A square card: derived from Card, so `is` has something to tell apart
  SquareCard = object(Card)
    Side: int64;
  end;

// Any Shape: Square and Rect both convert to it
func Report(const AShape: Shape);
begin
  println("area {}", AShape.Area());
end;

// is tests the real kind; as casts to it once we know
func Inspect(const ACard: Card);
begin
  if ACard is SquareCard then
    println("a Square: true, side {}", (ACard as SquareCard).Side);
  else
    println("a Square: false");
  end;
end;

var
  GSquare: Square;
  GRect: Rect;
  GSquareCard: SquareCard;
  GPlainCard: Card;

begin
  GSquare.Side := 3;
  GRect.Width := 3;
  GRect.Height := 4;
  Report(GSquare);
  Report(GRect);

  GSquareCard.Side := 3;
  Inspect(GSquareCard);
  Inspect(GPlainCard);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
area 9
area 12
a Square: true, side 3
a Square: false
```

`contracts_objects.adam` (below)

`contracts_objects.adam`: an object's invariant, and an override that keeps the contracts of the method it overrides.

```adam
module exe contracts_objects;

@contracts on;

type
  Tank = object
    hidden FLevel: int32;

    invariant self.FLevel <= 100;

    virtual method Fill(const ABy: int32): int32;
      requires ABy > 0;
      ensures result = old(self.FLevel) + ABy;
    begin
      self.FLevel := self.FLevel + ABy;
      return self.FLevel;
    end;
  end;

  // Its Fill keeps Tank's clauses though it writes none
  SlowTank = object(Tank)
    override method Fill(const ABy: int32): int32;
    begin
      return parent.Fill(ABy);
    end;
  end;

func Try(const ATank: ref Tank; const ABy: int32);
begin
  guard
    println("{}", ATank.Fill(ABy));
  except
    println("{}", excmsg());
  end;
end;

begin
  Try(ref Tank(), 40);
  Try(ref Tank(), 140);
  Try(ref SlowTank(), 0);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
40
invariant self.FLevel <= 100 is broken at contracts_objects.adam:33 (self.FLevel = 140)
requires ABy > 0 is broken by the call at contracts_objects.adam:55 (ABy = 0)
```

## Code made while compiling

`generics_auto.adam` (below)

`generics_auto.adam`: a generic routine whose result type is `auto`: each instance's is the type of its first return value.

```adam
module exe generics_auto;

// C's (0x7100 | A): a byte widens to int32, a wider A keeps its own type
func Mix<T>(const A: T): auto;
begin
  return 28928 | A;
end;

begin
  println("{}", Mix(uint8(1)));
  println("{}", Mix(int64(1) shl 40));
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
28929
1099511656704
```

`meta_emit.adam` (below)

`meta_emit.adam`: code as a value: a routine that writes a type and its routine, a statement put in twice, and an expression that reaches a routine as code.

```adam
module exe meta_emit;

// A counter that stops at ALimit
meta func MakeCounter(const AName: string; const ALimit: int32): CodeDecl;
begin
  return quote decl
    type
      splice(ident(AName)) = record
        Count: int32;
      end;

    func splice(ident("Add" + AName))(var ACounter: splice(ident(AName)); const AMany: int32);
    begin
      ACounter.Count := ACounter.Count + AMany;
      if ACounter.Count > splice(ALimit) then
        ACounter.Count := splice(ALimit);
      end;
    end;

    const
      splice(ident(AName + "Limit")): int32 = splice(ALimit);
  end;
end;

meta func Twice(const S: CodeStmt): CodeStmt;
begin
  return quote stmt
    splice(S);
    splice(S);
  end;
end;

// The call gives its argument as code: no quote
meta func OneMore(const E: CodeExpr): CodeExpr;
begin
  return quote expr(splice(E) + 1);
end;

emit MakeCounter("Coins", 10);

var
  LCoins: Coins;

begin
  AddCoins(LCoins, 7);
  println("{} of {} coins", LCoins.Count, CoinsLimit);
  print("clock:");
  emit Twice(quote stmt
    print(" tick");
  end);
  println();
  println("LCoins.Count + 1 is {}", meta(OneMore(LCoins.Count)));
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
7 of 10 coins
clock: tick tick
LCoins.Count + 1 is 8
```

`intrinsics_bits.adam` (below)

`intrinsics_bits.adam`: size and len, the bit intrinsics, nameof of a choice value, hash and FormatStr.

```adam
module exe intrinsics_bits;

type
  Mode = choices(Fast, Small);

begin
  println("{} {}", size(int64), len("four"));
  println("{} {} {}", popcount(uint8(0b1011)), leadingzeros(uint32(1)), trailingzeros(uint32(8)));
  println("{:x}", byteswap(uint16(0x1234)));
  println("{}", nameof(Mode.Small));
  println("{}", hash("adam") = hash("adam"));
  println("{}", FormatStr("{:05}", 42));
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
8 4
3 31 3
3412
Small
true
00042
```

## Running and testing

`concurrency_trylock.adam` (below)

`concurrency_trylock.adam`: take a lock only if it is free, and do something else if not.

```adam
module exe concurrency_trylock;

var
  GGuard: mutex;

func Look(): string;
begin
  trylock (GGuard) do
    return "free";
  else
    return "taken";
  end;
end;

var
  GLook: task string;

begin
  lock (GGuard) do
    // Another task looks while this one holds the lock
    GLook := async Look();
    println("{}", await GLook);
  end;
  GLook := async Look();
  println("{}", await GLook);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
taken
free
```

`testing_when.adam` (below)

`testing_when.adam`: a test that needs something a machine may lack names it with `when`; where it is false the test is NOT RUN, never passed.

```adam
module exe testing_when;

@unitTestMode on;

// Whether this machine has what the drawing test needs (a real check would open the
// device once and keep it); none here, so that test does not run
func GPUReady(): bool;
begin
  return false;
end;

begin
  println("the body does not run in test mode");
end.

test "adds two numbers"
begin
  testAssertEqualInt(4, 2 + 2);
end;

test "draws a frame" when GPUReady()
begin
  testFail("ran without a GPU");
end;
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text

╔══════════════════════════════════════════════════════════════╗
║                     Unit Test Runner                         ║
╚══════════════════════════════════════════════════════════════╝

Running 2 test(s)...

✅ PASS: adds two numbers
⚪ NOT RUN: draws a frame (when GPUReady() is false)

════════════════════════════════════════════════════════════════
Results: 1 passed, 0 failed, 1 not run, 2 total
════════════════════════════════════════════════════════════════
```

`debugger_marks.adam` (below)

`debugger_marks.adam`: @breakpoint marks a line for the debugger: under adam build -d or the editor's debugger the program stops there; a plain run goes straight past it.

```adam
module exe debugger_marks;

var
  GTotal: int64;

begin
  GTotal := 2;
  // The debugger stops here, before the next line runs
  @breakpoint;
  GTotal := GTotal * 10;
  println("total {}", GTotal);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
total 20
```

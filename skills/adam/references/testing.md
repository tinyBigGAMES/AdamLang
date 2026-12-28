<!-- Written for Adam 0.7.0. Generated: an edit here is lost at the next release. -->

# Tests, contracts and failures

## Tests

Tests are part of the language: no framework, no library. A test program imports the unit, turns
test mode on and holds test blocks after its `end.`: `temperature_tests.adam` (below)

`temperature_tests.adam`: the tests of a unit, in a program of their own: @unitTestMode on runs the test blocks after `end.` in place of the body, and the exit code is the number of tests that failed.

```adam
module exe temperature_tests;

@unitTestMode on;

import Temperature;

begin
end.

test "a positive temperature"
begin
  testAssertEqualFloat(212.0, ToFahrenheit(100.0));
end;

test "a negative temperature"
begin
  testAssertEqualFloat(-40.0, ToFahrenheit(-40.0));
end;

test "zero"
begin
  testAssertEqualFloat(32.0, ToFahrenheit(0.0));
end;
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text

╔══════════════════════════════════════════════════════════════╗
║                     Unit Test Runner                         ║
╚══════════════════════════════════════════════════════════════╝

Running 3 test(s)...

✅ PASS: a positive temperature
✅ PASS: a negative temperature
✅ PASS: zero

════════════════════════════════════════════════════════════════
Results: 3 passed, 0 failed, 3 total
════════════════════════════════════════════════════════════════
```

- In test mode the body does not run, so keep the tests in a program of their own (`Name_tests.adam`).
- Test blocks written in the unit itself run too, whenever a test program imports it.
- The exit code is the number of tests that failed, so a script can rely on it. A debug run ends with a
  `[Heap]` line after the results.
- A failed assert says the file, the line and both values, and the test goes on.
- `test "name" when Condition() begin .. end;` is reported NOT RUN where the condition is false: for a
  test that needs a window, a sound card or the network.

The asserts: `testAssert`, `testAssertTrue`, `testAssertFalse`, `testAssertEqualInt`,
`testAssertEqualUInt`, `testAssertEqualFloat`, `testAssertEqualStr`, `testAssertEqualBool`,
`testAssertEqualPtr`, `testAssertNil`, `testAssertNotNil` and `testFail`. The expected value comes first.
What each one takes is in [builtins.md](builtins.md).

Prove a new test can fail: change one expected value, see it fail, change it back.

`adamtest` is not for your program. It runs the tests of Adam itself.

The messages below name lines of the full files: a licence comment at their top is left out here, so the
numbers are higher than the lines you count.

## Contracts

`requires` says what a call must give and `ensures` what the routine gives back. They find a wrong
call at the line that made it: `contracts_basics.adam` (below)

`contracts_basics.adam`: requires and ensures: what a call must give a routine and what the routine promises back, each checked, a broken one caught by a guard.

```adam
module exe contracts_basics;

@contracts on;

var
  GStock: int32;

func Divide(const AValue: int32; const ABy: int32): int32;
  requires ABy <> 0;
begin
  return AValue div ABy;
end;

func Take(const ACount: int32);
  requires ACount > 0;
  ensures GStock = old(GStock) - ACount;
begin
  // The mistake a contract finds: the stock stops at zero, whatever was taken
  GStock := GStock - ACount;
  if GStock < 0 then
    GStock := 0;
  end;
end;

begin
  println("{}", Divide(20, 6));
  guard
    println("{}", Divide(1, paramcount())); // 0 as it runs: a 0 written here would not compile
  except
    println("{}", excmsg());
  end;
  GStock := 10;
  Take(4);
  println("stock {}", GStock);
  guard
    Take(7);
  except
    println("{}", excmsg());
  end;
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
3
requires ABy <> 0 is broken by the call at contracts_basics.adam:54 (ABy = 0)
stock 6
ensures GStock = old(GStock) - ACount is broken at contracts_basics.adam:42 (GStock = 0, old(GStock) = 6, ACount = 7)
```

- `result` is the value returned and `old(X)` what X was when the call began.
- An object's `invariant` holds after every call of its methods.
- A debug build checks them. A release build does not, unless it says `@contracts on;`.
- A contract is for a mistake in the program, not for bad input: check input with an `if`.

## When something fails

| You see | It is | Do |
| --- | --- | --- |
| `Error SM....` or `PR....` with a line | the source is not right Adam | look the code up, fix the first one, `adam check` again |
| `Error LK0001` (Windows) or `EL0002` (Linux) | the source is right, but nothing holds a routine it declares | check the library's name in the `external` line |
| `unhandled exception 14: index 3 is out of bounds` | the program ran and raised | build debug: the lines under it are the calls that led there, the first one where it went wrong; add a check or a `guard` |
| `FAIL` in a test run | the program ran and gave another value | read both values before you change either |
| `Leaked: 2` | objects never ended | see [ownership.md](ownership.md) |

A mistake the compiler finds, in `diagnostics_narrowing.adam` (below):

`diagnostics_narrowing.adam`: Adam never narrows a value silently: an int64 assigned to an int32 is an error at the value, and the build stops.

```adam
module exe diagnostics_narrowing;

var
  GBig: int64;
  GSmall: int32;

begin
  GBig := 5;
  GSmall := GBig;
  println("{}", GSmall);
end.
```

Compiler output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
<DIR>/diagnostics_narrowing.adam(33,13): Error SM0200: 'int64' does not convert implicitly to 'int32'; write int32(...)
```

adam exit code: 1.

A routine no library holds, found only by the link, so `adam check` accepts it: `diagnostics_link.adam` (below)

`diagnostics_link.adam`: a C function that no linked library holds: the program is right Adam, so `adam check` accepts it, and the build stops at the declaration that needs the function.

```adam
module exe diagnostics_link;

func clink no_such_function(): int32;
external;

begin
  println("{}", no_such_function());
end.
```

Compiler output on x86_64-windows-gnu:

```text
<DIR>/diagnostics_link.adam(30,1): Error LK0001: 'no_such_function' is used, but nothing in the program defines it
```

Compiler output on x86_64-linux-gnu:

```text
<DIR>/diagnostics_link.adam(30,1): Error EL0002: 'no_such_function' is used, but nothing in the program, its static libraries or the shared libraries of the version tables defines it
```

adam exit code: 1.

To find a cause, copy the few lines into a new small program and check that. `@breakpoint;` stops the
program there under `adam build Name.adam -d`. `@message hint "text";` prints a text while compiling.

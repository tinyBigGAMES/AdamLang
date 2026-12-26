<!-- Written for Adam 0.6.0. Generated: an edit here is lost at the next release. -->

# Tasks, parallel loops and locks

| I want to | Write |
| --- | --- |
| run a call beside this one and get its result | `LTask := async Work(5);` then `await LTask` |
| spread a loop over the processors | `for parallel I := 1 to 1000 do .. end;` |
| add to one total from many threads | `atomicadd(GTotal, 1);` |
| let one thread at a time into some lines | `lock (GMutex) do .. end;` |
| ask a task to stop | `cancel(LTask);`, and in the task `if cancelled() then` |

## A task and a parallel loop

Both, with the same result on every run: `readme_first_look.adam` (below)

`readme_first_look.adam`: the README's first look: a task computes a square on a thread of its own while a for parallel loop adds 1 to 100 across the processors with atomicadd, then await gives the task's result.

```adam
module exe readme_first_look;

// The square of AValue, run as a task
func Square(const AValue: int64): int64;
begin
  return AValue * AValue;
end;

var
  LTask: task int64;
  LSum: int64;

begin
  LTask := async Square(12);
  LSum := 0;
  for parallel I := 1 to 100 do
    atomicadd(LSum, I);
  end;
  println("square {}", await LTask);
  println("sum {}", LSum);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
square 144
sum 5050
```

## Locks

`concurrency_lock.adam` (below) keeps a counter right:

`concurrency_lock.adam`: two tasks add to one counter, each step under the same mutex, so no step is lost; await of a plain task waits for it.

```adam
module exe concurrency_lock;

var
  GCount: int64;
  GGuard: mutex;

// Adds one to GCount AHits times, each under the lock
func Hit(const AHits: int64);
var
  LI: int64;
begin
  for LI := 1 to AHits do
    lock (GGuard) do
      GCount := GCount + 1;
    end;
  end;
end;

var
  GOne: task;
  GTwo: task;

begin
  GOne := async Hit(1000);
  GTwo := async Hit(1000);
  await GOne;
  await GTwo;
  println("count {}", GCount);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
count 2000
```

## Results, exceptions, blocks and cancelling

`concurrency_tasks.adam` (below) shows each:

`concurrency_tasks.adam`: async and await: a call on a thread of its own, its result, its exception, a block form, and cancelling.

```adam
module exe concurrency_tasks;

var
  GLog: string;
  GBlockSaw: int64;

// 1 + 2 + .. + ACount; a negative count raises
func Sum(const ACount: int64): int64;
var
  LI: int64;
  LTotal: int64;
begin
  if ACount < 0 then
    raise("no negative counts");
  end;
  LTotal := 0;
  for LI := 1 to ACount do
    LTotal += LI;
  end;
  return LTotal;
end;

// No result: its task is a plain `task`
func Work();
begin
  GLog := "work done";
end;

// Runs until its task is cancelled; says whether that is why it stopped
func Wait(): bool;
begin
  while not cancelled() do
    // a real task would do a piece of its work on each pass
  end;
  return cancelled();
end;

// The block copies LValue at the async, so the later change is not seen there
func BlockCopies();
var
  LValue: int64;
  LTask: task;
begin
  LValue := 1;
  LTask := async begin
    // GBlockSaw is a global: shared, so the routine reads what the block wrote
    GBlockSaw := LValue;
  end;
  LValue := 2;
  await LTask;
  println("block saw {}, routine has {}", GBlockSaw, LValue);
end;

var
  GSmall: task int64;
  GLarge: task int64;
  GBad: task int64;
  GWork: task;
  GWaiter: task bool;

begin
  // Two calls run at the same time; await collects each result
  GSmall := async Sum(10);
  GLarge := async Sum(100);
  println("sums {} and {}", await GSmall, await GLarge);

  // A plain task: await is a statement
  GWork := async Work();
  await GWork;
  println("logged: {}", GLog);

  // The raise inside the task comes back out of await
  GBad := async Sum(-1);
  guard
    println("never {}", await GBad);
  except
    println("caught: {}", excmsg());
  end;

  BlockCopies();

  // Ask the waiting task to stop, then collect its answer
  GWaiter := async Wait();
  cancel(GWaiter);
  println("stopped after the cancel: {}", await GWaiter);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
sums 55 and 5050
logged: work done
caught: no negative counts
block saw 1, routine has 2
stopped after the cancel: true
```

## Rules

- `task int64` is the type of a task that gives an int64, `task` alone of one that gives nothing.
- `await` raises again what the call raised. Put the `guard` around the `await`.
- A parallel loop declares its own variable. The passes run in no fixed order: gather results and
  print them after the loop.
- A pass may write its own element of an array with no lock. A variable two passes write needs an
  atomic or a lock; a plain `+=` there loses updates and the compiler does not warn.
- `async begin .. end` reads copies of the routine's variables, taken when it starts.
- `ready(LTask)` tells whether it has ended, without waiting. `trylock` enters only if it can.
- `workerindex()` and `workercount()` tell a pass which worker runs it.
- `atomicload`, `atomicstore`, `atomicswap` and `atomiccas` are the other atomics.
- A `ref` may be shared between threads: its count is safe. What it points to is not: lock it.
- A `threadstatic` block declares variables each thread has a copy of.
- The program waits for its running tasks before it ends.

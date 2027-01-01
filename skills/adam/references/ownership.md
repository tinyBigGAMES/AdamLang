<!-- Written for Adam 0.8.0. Generated: an edit here is lost at the next release. -->

# Ownership and lifetime

You free nothing by hand. Strings, arrays, lists and objects end by themselves.

## Which one to use

| Write | Meaning | Use it when |
| --- | --- | --- |
| `GDog: Dog;` | the object itself, in the variable; copying it makes a second one | it belongs to one place |
| `GDog: ref Dog;` | a shared owner on the heap; the last one to let go ends the object | several places use it, or it stands for a kind below its declared type |
| `GDog: own Dog;` | the one owner on the heap; it moves, it is never copied | exactly one place may own it |
| `GDog: weak Dog;` | watches an object a `ref` holds, without keeping it alive | something points back at its owner |

- Make one with `ref Dog()` or `own Dog()`, the arguments of its `init` between the parentheses.
- Hand an `own` on with `move`: `self.FDog := move(ADog);` leaves `ADog` nil. A new object or a routine's
  result needs none. `LDogs.Add(move(LDog));` gives it to a `List<own Dog>`; `LDogs[0]` is then the dog
  itself, still the list's, and `LDogs.RemoveLast()` hands it back.
- `=` on two `ref` asks for the same object; `<` runs the object's own `operator <`.
- Let go with `GDog := nil;`, or by leaving the routine. There is no `Free`.
- A fresh `ref`, `own` or `weak` is nil. Using it raises `access through a nil own / ref`.
- `init` runs when the object is made, `done` when it ends. Put what must be undone (a closed file,
  a released handle) in `done`. A `copy` section says what copying the object means, when the
  plain copy is not right.

In a program: `objects_lifetime.adam` (below)

`objects_lifetime.adam`: an object's init and done, a read-only property, an interface it implements, and an own that holds an object on the heap.

```adam
module exe objects_lifetime;

type
  Shape = interface
    const method Area(): int64;
  end;

  Box = object implements Shape
    hidden FSide: int64;

    property Side: int64 read FSide;

    init(const ASide: int64);
    begin
      self.FSide := ASide;
      println("box {} built", ASide);
    end;

    done;
    begin
      println("box {} ends", self.FSide);
    end;

    virtual const method Area(): int64;
    begin
      return self.FSide * self.FSide;
    end;
  end;

// The area of any shape
func Report(const AShape: Shape);
begin
  println("area {}", AShape.Area());
end;

// A box held by value: built at its declaration, ended when the routine ends
func ByValue();
var
  LBox: Box(3);
begin
  println("side {}", LBox.Side);
  Report(LBox);
end;

// A box on the heap: its own ends it with the routine
func OnTheHeap();
var
  LBox: own Box;
begin
  LBox := own Box(5);
  println("area {}", LBox.Area());
end;

begin
  ByValue();
  OnTheHeap();
  println("done");
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
box 3 built
side 3
area 9
box 3 ends
box 5 built
area 25
box 5 ends
done
```

An `own` handed on, into a list and out of it: `objects_move.adam` (below)

`objects_move.adam`: an own handed on with move: into a field, into a List that owns its items, and out of it again; what gave it is nil.

```adam
module exe objects_move;

import System.Collections;

type
  Car = object
    Driver: string;

    init(const ADriver: string);
    begin
      self.Driver := ADriver;
    end;

    done;
    begin
      println("{} ends", self.Driver);
    end;

    // What puts two cars in order: a list of them sorts by it
    operator <(const A: Car; const B: Car): bool;
    begin
      return A.Driver < B.Driver;
    end;
  end;

  Garage = object
    FCar: own Car;

    // Takes the car: the caller hands it over with move
    method Park(ACar: own Car);
    begin
      self.FCar := move(ACar);
    end;
  end;

func Demo();
var
  LGarage: Garage;
  LCar: own Car;
  LCars: List<own Car>;
begin
  LCar := own Car("Ada");
  LGarage.Park(move(LCar));
  println("the garage has {}, the variable is empty: {}", LGarage.FCar.Driver, LCar = nil);

  // A new object moves in by itself; a variable is moved
  LCars.Add(own Car("Cy"));
  LCar := own Car("Bob");
  LCars.Insert(0, move(LCar));
  // LCars[0] is the car itself, in place: it stays the list's
  println("{} cars, the first is {}", LCars.Count, LCars[0].Driver);
  LCars.Sort();
  println("sorted: {} {}", LCars[0].Driver, LCars[1].Driver);
  LCar := LCars.RemoveLast();
  println("{} leaves the list, {} left", LCar.Driver, LCars.Count);
end;

begin
  Demo();
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
the garage has Ada, the variable is empty: true
2 cars, the first is Bob
sorted: Bob Cy
Cy leaves the list, 1 left
Bob ends
Cy ends
Ada ends
```

`own`, `ref` and `weak` side by side, with `alive` and `lock`, in `objects_owners.adam` (below):

`objects_owners.adam`: objects on the heap: own, ref and weak, and when the object ends.

```adam
module exe objects_owners;

type
  Item = object
    Title: string;

    init(const ATitle: string);
    begin
      self.Title := ATitle;
      println("+ built {}", ATitle);
    end;

    done;
    begin
      println("- ended {}", self.Title);
    end;
  end;

// Builds an Item and hands its ownership to the caller: return moves an own
func Make(const ATitle: string): own Item;
var
  LItem: own Item;
begin
  LItem := own Item(ATitle);
  return LItem;
end;

func ShowOwn();
var
  LItem: own Item;
begin
  println("-- own: one owner");
  // The own built in Make moves into LItem; nothing is copied
  LItem := Make("crate");
  println("moved out of Make, still {}", LItem.Title);
  // The sole owner lets go: the object ends right here
  LItem := nil;
  println("own set to nil");
end;

func ShowRef();
var
  LFirst: ref Item;
  LSecond: ref Item;
begin
  println("-- ref: shared owners");
  LFirst := ref Item("shared");
  // Copying a ref: now two owners
  LSecond := LFirst;
  LFirst := nil;
  println("first ref let go, the second still holds {}", LSecond.Title);
  // The last owner lets go: now it ends
  LSecond := nil;
  println("last ref let go");
end;

func ShowWeak();
var
  LOwner: ref Item;
  LWatcher: weak Item;
  LBorrowed: ref Item;
begin
  println("-- weak: a watcher");
  LOwner := ref Item("watched");
  // A weak is made from a ref; it is not an owner
  LWatcher := LOwner;
  LBorrowed := lock(LWatcher);
  println("alive: {}, through lock: {}", alive(LWatcher), LBorrowed.Title);
  // Drop both owners: the weak does not keep the object alive
  LBorrowed := nil;
  LOwner := nil;
  println("alive: {}, lock gives nil: {}", alive(LWatcher), lock(LWatcher) = nil);
end;

begin
  ShowOwn();
  ShowRef();
  ShowWeak();
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
-- own: one owner
+ built crate
moved out of Make, still crate
- ended crate
own set to nil
-- ref: shared owners
+ built shared
first ref let go, the second still holds shared
- ended shared
last ref let go
-- weak: a watcher
+ built watched
alive: true, through lock: watched
- ended watched
alive: false, lock gives nil: true
```

## Strings, arrays and lists are values

After `GB := GA;` a change to `GB` never shows in `GA`, for a string, an array, a `List` and a `Map`
alike. The copy itself is cheap: it is made only when one of them changes. To let a routine change the caller's own, pass it as `var`.

## The mistake that leaks

Two objects that hold each other by `ref` never end. The one that looks back holds a `weak`, in `lifetime_cycle.adam` (below):

`lifetime_cycle.adam`: two objects that hold each other never end: a `ref` both ways keeps both alive. The one that only looks back holds a `weak`, and both end with their owner.

```adam
module exe lifetime_cycle;

type
  // The mistake: each keeps the other alive
  LoopNode = object
    Title: string;
    Other: ref LoopNode;

    done;
    begin
      println("ended {}", self.Title);
    end;
  end;

  // The fix: Child is owned, Parent is only watched
  TreeNode = object
    Title: string;
    Child: ref TreeNode;
    Parent: weak TreeNode;

    done;
    begin
      println("ended {}", self.Title);
    end;
  end;

func ShowMistake();
var
  LFirst: ref LoopNode;
  LSecond: ref LoopNode;
begin
  LFirst := ref LoopNode();
  LSecond := ref LoopNode();
  LFirst.Title := "first";
  LSecond.Title := "second";
  LFirst.Other := LSecond;
  LSecond.Other := LFirst;
end;

func ShowFix();
var
  LParent: ref TreeNode;
  LChild: ref TreeNode;
begin
  LParent := ref TreeNode();
  LChild := ref TreeNode();
  LParent.Title := "parent";
  LChild.Title := "child";
  LParent.Child := LChild;
  LChild.Parent := LParent;
end;

begin
  println("-- a ref both ways");
  ShowMistake();
  println("nothing ended");
  println("-- a weak back");
  ShowFix();
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
-- a ref both ways
nothing ended
-- a weak back
ended parent
ended child
```

A debug build finds it. At the end of that program it prints:

```text
[Heap] Allocs: 4, Frees: 2, Leaked: 2
lifetime_cycle.adam(74,13): 1 leak, 40 bytes, LoopNode
```

The place named is where the leaked object was made (its line in the full file, whose licence comment is
left out above). `Leaked: 0` is the goal of every debug run. A
release build counts nothing and prints no report.

## Memory by hand

Only for C libraries: `getmem`, `resizemem` and `freemem` for bytes, `create` and `destroy` for a
record. Pair each with a `defer` on the next line. Nothing frees these for you.

<!-- Written for Adam 0.9.0. Generated: an edit here is lost at the next release. -->

# Programs for a browser

The target is `wasm64-none-js`. It is the same language and a normal program: a main loop, waits and
files, no callbacks forced on you. It runs in Chrome and Edge 137, Firefox 153, or later.

```text
adam build Name.adam -t wasm64-none-js -r
adam build Name.adam -t wasm64-none-js -opt fast
```

The first runs it in a window, and what it prints comes to the terminal. The second writes a folder for any
web server: the `.wasm`, its script and `index.html`. Such a page does not start from a double-clicked file.
A page of your own is `Name.html` beside `Name.adam`.

An operating system's units and what draws through a native window (`System.Raylib.Ext`, `System.Raven.Ext`,
`System.Curl.Ext`) are not there. The rest of the std is, by the same imports: `System.SysUtils`, `System.IO`,
`System.JSON.Ext`, `System.TOML.Ext`, `System.XML.Ext`, `System.Zlib.Ext`, `System.PNG`, `System.CustomIO`.

## Which unit

| You want | Take |
| --- | --- |
| a game, a drawing, sound, keys, touch | the `.Ext` units with a window and a frame loop |
| a game with scenes, physics, tweens, particles, tile maps | the package `Phaser`, below |
| a page of buttons, lists and fields | `System.Web.DOM.Ext` |
| something the browser has, by the browser's own names | the raw unit, such as `System.Web.Crypto` |
| something no unit has | `JSObject` of `System.JS`, by name |
| a JavaScript library or a file of your own | `external "file.js"` |

Each is listed in [stdlib.md](stdlib.md), and each unit of the browser has a whole program that uses it, in the
folder of `res/examples/web` named after it: `res/examples/web/Storage` for `System.Web.Storage`. Read that
one before you write against the unit.

## A picture that moves

The names are those of the desktop's `System.Raylib.Ext`, so a 2D game moves over mostly by its imports:
`web_draw.adam` (below)

`web_draw.adam`: a moving picture in a browser: the same loop a desktop game has. It ends by itself after a few frames.

```adam
module exe web_draw;

// So the plain `adam build` makes it for the browser
@target "wasm64-none-js";

import System.Web.Window.Ext, System.Web.Canvas.Ext, System.Web.Input.Ext, WebScore;

var
  GWin: Window;
  GBall: Vector2;
  GFrames: int32;

begin
  GWin := Window.Config().Size(640, 360).Title("Ball").TargetFPS(60).Open();
  GBall := Vector2(x: 0.0f, y: 180.0f);
  while GWin.Running() do
    // One fixed step for each frame
    GBall.x := GBall.x + 4.0f;
    if Keyboard.Pressed(Key.Space) then
      GBall.x := 0.0f;
    end;

    GWin.BeginFrame();
    GWin.Clear(BLACK);
    Draw.Circle(GBall, 20.0f, GOLD);
    GWin.EndFrame();

    GFrames++;
    if GFrames = 5 then
      GWin.Close();
    end;
  end;
  println("the ball is at {}", GBall.x);
  println("best: {}", BestScore(GFrames));
end.
```

Output on wasm64-none-js:

```text
the ball is at 20
best: 5
```

## A game with Phaser

Phaser 4 is a package: `adam package add Phaser`, once the program has its `@target` line (before it, the
package is compiled for the desktop and says PK0064). `packages_phaser.adam` (below)

`packages_phaser.adam`: a game with the Phaser package: a title that waits for a second, then a level where a ball falls on a floor. It ends by itself then.

```adam
module exe packages_phaser;

@target "wasm64-none-js";

// Phaser.JS is Phaser under its own names, Phaser what makes it short to use
import Phaser.JS, Phaser;

var
  GGame: PhaserApp;
  GLanded: bool;

// Phaser calls a scene's routine with that scene, once as it begins
func CreateTitle(const AScene: PhaserScene);
begin
  AScene.add.text(40, 40, "Ready?").setFontSize(32);
  println("the title is there");
  AScene.time.delayedCall(1000, func() begin AScene.scene.start("level"); end);
end;

func CreateLevel(const AScene: PhaserScene);
var
  LBall: PhaserArc;
  LFloor: PhaserRectangle;
begin
  LBall := AScene.add.circle(320, 60, 16, 0xFFD166);
  LFloor := AScene.add.rectangle(320, 340, 640, 20, 0x3E8E3A);
  // The physics moves what it was given; true: this one never moves
  AScene.physics.add.existing(LBall);
  AScene.physics.add.existing(LFloor, true);
  AScene.physics.add.collider(LBall, LFloor, func()
    begin
      // It may touch again in the frames before the game has ended
      if not GLanded then
        GLanded := true;
        println("the ball has landed");
        GGame.Stop();
      end;
    end);
end;

begin
  GGame := PhaserApp("Falling ball", 640, 360);
  GGame.UseArcade(900);
  GGame.Stage("title").OnCreate := CreateTitle;
  GGame.Stage("level").OnCreate := CreateLevel;
  GGame.Run();
  println("the game is over");
end.
```

Output on wasm64-none-js:

```text
the title is there
the ball has landed
the game is over
```

- Never write JavaScript or `external` lines for it: `Phaser.JS` has every type under Phaser's own names, so
  `Phaser.GameObjects.Sprite` is `PhaserSprite` and `Phaser.Math.Between` is `PhaserMath.Between`. A word of Adam
  gets a `_`: `type_`, `repeat_`, `end_`. Not sure of a name: search `Phaser.JS.adam`, never guess.
- A scene is its `AScene` parameter, where Phaser's documentation writes `this`.
- Settings: `Settings<PhaserParticleEmitterConfig>(R"({"speed": 90})")`, or `New()` and its members. What a type
  has no name for, such as the property a tween changes: `LHow.Set("scale", 1.2);`.
- One of several kinds is made its own type with `As`: `LSprite.body.As<PhaserBody>()`.
- Phaser calls the scene's routines: no `Delay`, file or request in them. `GGame.Stop()` ends `Run`.
- Files: put them in `assets`, call `GGame.UseAssets(ProjectPassword());` before `Run`, load by name.
- `.filters` is empty with no graphics card: ask `AScene.game.config.renderType` first.

## A page

`web_page.adam` (below)

`web_page.adam`: a page in a browser: elements, clicks, and work that waits. A handler cannot wait, so it notes what is wanted and lets the program do it.

```adam
module exe web_page;

import System.IO, System.Web.DOM, System.Web.DOM.Ext;

type
  // What a handler asks the program for
  Wish = choices(None, Load, Leave);

var
  GWish: Wish;
  GList: Element;

func Want(const AWish: Wish);
begin
  GWish := AWish;
  Page.Quit();
end;

// One call for each row: closures made in one loop would all share the loop's variable
func AddRow(const AName: string);
begin
  GList.Add("li").Text(AName).OnClick(func() begin println("chosen: {}", AName); end);
end;

// Two clicks, as a person makes them
func ClickBoth();
begin
  GList.Children()[1].Call("click");
  Page.Find("#load").Call("click");
end;

begin
  GList := Page.Body().Add("ul");
  AddRow("Ada");
  AddRow("Niklaus");
  Page.Body().Add("button").Attribute("id", "load").Text("Load").OnClick(func() begin Want(Wish.Load); end);
  Page.After(0.01, func() begin ClickBoth(); end);

  while GWish <> Wish.Leave do
    GWish := Wish.None;
    // The page lives until a handler calls Page.Quit
    Page.Run();
    if GWish = Wish.Load then
      // Here the program may wait as long as it likes
      Delay(20);
      println("loaded");
      GWish := Wish.Leave;
    end;
  end;
end.
```

Output on wasm64-none-js:

```text
chosen: Niklaus
loaded
```

## What the browser calls back

- A closure given to the browser runs at once, while your program waits. So it cannot wait itself: a
  `Delay`, a file or a request in it raises an error. Note what is wanted, call `Page.Quit()`, and
  do it in the program's own loop, as above.
- Closures made in one loop share the loop's variable. Make each in a routine of its own.
- An error that nothing takes in a closure goes to the JavaScript that called it, as its own error.

## Any JavaScript value

`web_objects.adam` (below)

`web_objects.adam`: any JavaScript value by its name: JSObject of System.JS. Get, Set and Call reach what no unit has, and As<T> makes an Adam value of one.

```adam
module exe web_objects;

import System.JS;

var
  GFruits: JSObject;
  GShip: JSObject;

begin
  println("{}", JSGlobal("Math").Call("max", 3, 7, 5).As<int32>());

  // New is JavaScript's `new`
  GFruits := JSGlobal("Array").New();
  GFruits.Call("push", "pear", "apple", "fig");
  GFruits.Call("sort");
  println("{} fruits, first {}", GFruits.Get("length").As<int32>(), GFruits.Get(0).As<string>());

  // A closure is a function JavaScript calls, there and then
  GFruits.Call("forEach", func(const AFruit: JSObject) begin println("- {}", AFruit.As<string>()); end);

  // An object with members of its own
  GShip := JSGlobal("Object").New();
  GShip.Set("name", "Beagle");
  GShip.Set("masts", 3);
  println("{}", JSGlobal("JSON").Call("stringify", GShip).As<string>());

  // null and undefined are an empty JSObject
  println("no rudder: {}", GShip.Get("rudder").IsEmpty());

  // What JavaScript throws is an Adam error
  guard
    JSGlobal("JSON").Call("parse", "{broken");
  except
    println("refused");
  end;
end.
```

Output on wasm64-none-js:

```text
7
3 fruits, first apple
- apple
- fig
- pear
{"name":"Beagle","masts":3}
no rudder: true
refused
```

- `As<T>()` gives an Adam value and raises when the value is another kind. `As<array of uint8>()` takes bytes.
- What a call gives as a promise is awaited with `.Wait()`.
- `JSThis()` is the object a closure was called on.
- A `JSObject` lives as long as an Adam variable holds it. It goes into an `object`, never into a `record`.

## The browser's own types

The raw units are written like this, and so is a type of your own over something they lack: `web_types.adam` (below)

`web_types.adam`: types the browser has, declared with `external web`. A type holds headings alone; the units of System.Web are written this way.

```adam
module exe web_types;

import System.JS;

type
  // The browser's words, each a value; one Adam cannot spell stands in quotes
  EndingType = choices(transparent, native_ = "native"); external web;

  // A dictionary: JavaScript's plain object, with the members it may have
  BlobPropertyBag = object(JSObject)
    static method New(): BlobPropertyBag;
    property type_: string read; write;
    property endings: EndingType read; write;
  end; external web name "Object";

  Blob = object(JSObject)
    static method New(const parts: array of string; const options: BlobPropertyBag): Blob;
    // `type` is an Adam word, so its name ends in `_`
    property type_: string read;
    property size: int64 read;
    // JavaScript gives a promise here: the call waits for what it comes to
    const method text(): string; waits;
  end; external web;

  // `...` takes any number of values
  JSList = object(JSObject)
    static method of_(...): JSList;
    const method join(const separator: string): string;
  end; external web name "Array";

  Event = object(JSObject)
    // A value the class itself has
    static property BUBBLING_PHASE: uint16 read;
  end; external web;

var
  GHow: BlobPropertyBag;
  GNote: Blob;

begin
  GHow := BlobPropertyBag.New();
  GHow.type_ := "text/plain";
  GHow.endings := EndingType.transparent;
  GNote := Blob.New(["Hello, ", "browser"], GHow);
  println("{} bytes of {}", GNote.size, GNote.type_);
  println("{}", GNote.text());
  println("{}", JSList.of_(1, "two", true).join(" "));
  println("{}", Event.BUBBLING_PHASE);
end.
```

Output on wasm64-none-js:

```text
14 bytes of text/plain
Hello, browser
1 two true
3
```

- A dictionary is made with `New()`, then filled. Set its members on a variable, not on a call's result.
- What may be null comes back as a `JSObject`: ask `IsEmpty()`, then `As<T>()`.
- `.As<HTMLInputElement>()` makes the special type of a general one.
- A raw unit and an `.Ext` one may both have a name, such as `Window`: the one imported last is meant.
- A large API is not written by hand: `adam webimport mine.webimport.toml` writes the unit from its Web IDL.
  `res/webimport/howto.webimport.toml` explains every setting. The unit it writes is never edited.

## A JavaScript file

`web_script.adam` (below)

`web_script.adam`: calling a JavaScript file of your own, src/web_script.js of the project beside this one: export function shout(text) { return text.toUpperCase() + "!"; } export function halves(numbers) { return Float64Array.from(numbers, (n) => n / 2); } export async function later(ms) { await new Promise((done) => setTimeout(done, ms)); return ms; }

```adam
module exe web_script;

// The project's own src folder, where the file is; the build looks for each routine in it
@addlibrarypath "$R:src";

func shout(const AText: string): string; external "web_script.js";
func halves(const ANumbers: array of float64): array of float64; external "web_script.js";
// An async function: the call waits for its answer
func later(const AMilliseconds: int32): int32; external "web_script.js";

var
  GHalves: array of float64;

begin
  println("{}", shout("ahoy"));
  GHalves := halves([3.0, 8.0]);
  println("{} {}", GHalves[0], GHalves[1]);
  println("waited {} ms", later(20));
end.
```

Output on wasm64-none-js:

```text
AHOY!
1.5 4
waited 20 ms
```

- Numbers, `bool`, `string`, arrays of numbers, `JSObject` and closures cross. A record does not.
- An `int64` is a BigInt in a file of yours, and a plain number in an `external web` type.
- `external "physics.wasm"` names a wasm file's routines, which take numbers alone.
- Another file the page needs goes along with `@copyfile "$R:src/worker.js";`.

## A DLL for the browser

`web_library.adam` (below)

`web_library.adam`: a DLL for the browser: JavaScript imports the script beside it. import { Add, Slow, SlowAsync } from "./web_library.js"; Add(2, 3);               // answers at once await SlowAsync(5);      // a routine that waits is called by its Async name

```adam
module dll web_library;

import System.IO;

public func Add(const AA: int32; const AB: int32): int32;
begin
  return AA + AB;
end;

public func Slow(const AValue: int32): int32;
begin
  Delay(100);
  return AValue * 2;
end;

end.
```

Built on wasm64-none-js; not run.

Another Adam program takes it as any DLL: `external "web_library.wasm"`. `module lib` gives one `.wasm` to link.

## C libraries

JSON, TOML, XML, zlib and zip archives work as on the desktop, and `System.HookIO` gives a C library an
Adam stream by its `io://` path: `web_archive.adam` (below)

`web_archive.adam`: C libraries in a browser program: a zip made and read by the vendored minizip and zlib, its settings parsed by yyjson, every line as a desktop program has it.

```adam
module exe web_archive;

import System.IO, System.CustomIO, System.HookIO, System.JSON.Ext;

var
  GWriter: ZipWriter;
  GArchive: IOSource;
  GPrefix: string;
  GJSON: JSON;

begin
  // $D: is the private storage the browser keeps for the program
  WriteAllText("$D:scores.json", "{\"player\": \"Ann\", \"scores\": [10, 25]}");
  println("packed: {}", GWriter.Open("$D:game.zip") and GWriter.AddFile("$D:scores.json", "data/scores.json") and
    GWriter.Close());

  // an io:// path is a file to every C library in the program
  GArchive := CreateZipIOSource("$D:game.zip");
  GPrefix := RegisterIOSource(GArchive);
  GJSON := JSON.FromFile(GPrefix + "/data/scores.json");
  if GJSON.ErrorText() = "" then
    println("{} scored {}", GJSON.Get("player").AsString(), GJSON.Get("scores[1]").AsInt64());
  else
    println("{}", GJSON.ErrorText());
  end;
  UnregisterIO(GPrefix);
  IOSourceClose(GArchive);
end.
```

Output on wasm64-none-js:

```text
packed: true
Ann scored 25
```

A C library of the user's own: compile it with clang into one linkable `mylib.wasm`, put its folder in
`@addlibrarypath`, name it `external "mylib"`, or let `adam cimport` write the unit with
`targets = ["wasm64-none-js"]`. The command is on the docs page "Vendored libraries", under "A C library of
your own". C's own library underneath comes by itself: there is nothing to import for it, and never declare
`malloc`. A C call that opens or reads a file waits, so it cannot stand in a closure the browser calls.

## Files

| Path | What it is |
| --- | --- |
| `$P:level.json` | beside the page, read only |
| `$D:save.dat` | the program's own storage, there on the next visit |
| `Files.Pick(".png")` of `System.Web.Storage.Ext` | a file the person chooses, as a path to read; `""` is none |
| `Files.Download("$D:drawing.png")` | gives the person a file |

A path of the computer's disk is not there.

## A unit for one world

A unit that only makes sense in a browser says so before its imports, as `WebScore.adam` does: `WebScore.adam` (below)

`WebScore.adam`: a unit for the browser alone, with the guard such a unit begins with: a program for Windows or Linux that imports it stops at once, in words that help.

```adam
module unit WebScore;

@ifndef TARGET_WASM64
@message fatal "WebScore is for a browser program: build with -t wasm64-none-js";
@endif

import System.Web.Storage.Ext;

/// Keeps a score when it beats the best one so far.
/// @param AScore the new score
/// @returns the best score, this one or the one kept on an earlier visit
public func BestScore(const AScore: int32): int32;
begin
  if AScore > Store.Get("best", 0) then
    Store.Put("best", AScore);
  end;
  return Store.Get("best", 0);
end;

end.
```

A unit: it is built into the program that imports it.

A unit over a C library that no browser has guards the other way, with `@ifdef TARGET_WASM64`.

## When it goes wrong

A debug build is made for the browser's own tools. `adam build Name.adam -t wasm64-none-js -r`, then F12 in
the window (Chrome or Edge on any server): under Sources, `source` holds the `.adam` files. Breakpoints go on
their lines, the call stack has Adam's names, Scope shows the variables with their Adam values. What the
program prints is in the terminal and in the console.

- `-d`, `adam dap` and `@breakpoint;` are for native programs: here they stop nothing.
- An agent with no window prints: `eprintln("{}", LValue);`. An exception nobody handles names its lines.
- `<Name>.wasm.map` beside the `.wasm` holds the source text. Give a web server the `-opt fast` build,
  which has none; `-g` with it puts names and lines back, no variables.
- `adam bench -t wasm64-none-js` times the kernels in a browser, beside the machine's native C.

## Not there

- Threads: the compiler refuses `async` and `for parallel` for this target. Do the work in turn, or a piece of
  it in every frame; a generator (`yield`) is a good way to cut it.
- What a browser or a machine may lack (a camera, WebGPU, a passkey) is asked first, and a "no" is an
  answer to show, not an error.

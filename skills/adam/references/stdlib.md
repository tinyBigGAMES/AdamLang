<!-- Written for Adam 0.8.0. Generated: an edit here is lost at the next release. -->

# The standard library

A unit is imported by name, with no path, and works the same on Windows and Linux. A browser program
imports those that need no C library and no operating system; any other stops the build and says so. A routine that can
fail returns `false` and leaves its `var` result empty; it does not raise, unless its `///` text says so.

## Common tasks

| I want to | Import | Use |
| --- | --- | --- |
| read or write a text file | `System.IO` | `ReadAllText`, `WriteAllText` |
| read or write bytes | `System.IO` | `ReadAllBytes`, `WriteAllBytes` |
| read a file piece by piece, or from an archive | `System.CustomIO` | `CreateFileIO`, `CreateZipFileIO` |
| list, make, remove folders | `System.IO` | `GetFiles`, `ForceDirectories`, `RemoveDir` |
| take a path apart | `System.SysUtils` | `ExtractFileName`, `ExtractFileDir`, `ExtractFileExt`, `ChangeFileExt` |
| split, join, trim, find, replace | `System.SysUtils` | `SplitString`, `JoinStrings`, `Trim`, `IndexOf`, `ReplaceStr` |
| turn text into a number | `System.SysUtils` | `TryStrToInt`, `StrToIntDef`, `TryStrToFloat` |
| format a value as text | built in | `FormatStr("{:.2f}", LPrice)` |
| a growing list, a map, a set | `System.Collections` | `List<T>`, `Map<K, V>`, `Set<T>` |
| read or write JSON | `System.JSON.Ext` | `JSON` |
| read TOML settings | `System.TOML.Ext` | `TOMLDocument` |
| square roots, rounding, random numbers | `System.Math` | `Sqrt`, `Round`, `Clamp`, `RandomInt` |
| run another program | `System.Process` | `RunProcess`, `RunAttached` |
| measure time, wait | `System.Diagnostics`, `System.IO` | `StartNew`, `Delay` |
| the date and time, a date read or written, days between | `System.DateTime` | `Now()`, `DateTime.TryParse`, `DateTime.Format`, `DateTime.AddDays` |
| search or change text by a pattern | `System.Regex` | `Regex.Compile`, `Regex.Find`, `Regex.Replace`, `Regex.Split` |
| the program's arguments | built in | `paramcount()`, `paramstr(1)` |
| ask for a line, read a key, colours | `System.Console` | `LineEditor.ReadLine`, `ReadKey`, `SetForegroundColor` |
| fetch over https | `System.Curl.Ext` | its `///` text |
| a window, drawing, sound, a game | `System.Raylib.Ext` | `res/examples/raven` and its `///` text |
| the same in a browser (wasm64-none-js) | `System.Web.Window.Ext`, `System.Web.Canvas.Ext`, `System.Web.Input.Ext`, `System.Web.Audio.Ext`, `System.Web.Video.Ext` | `res/examples/wasm/slingshot`; `Window.Config`, `Draw.Circle`, `Keyboard.Down`, `SoundRes.Play`, `VideoRes.Play` |
| three dimensions, models, shaders in a browser | `System.Web.WebGL.Ext` | `Camera3D`, `MeshRes.Cube`, `ModelRes`, `ShaderRes.FromCode` |
| compute on the graphics card, WGSL shaders, in a browser | `System.Web.WebGPU.Ext` | `GpuCard.Ready`, `GpuBufferRes.From`, `GpuShaderRes.Run`, `GpuShaderRes.Paint` |
| a web page of buttons and fields | `System.Web.DOM.Ext` | `Page.Find`, `Page.Body`, `Page.Run` |
| fetch a file or ask a service from a page | `System.Web.Fetch.Ext` | `Fetch`, `Fetch.OK`, `Fetch.Start` |
| keep values between two visits of a page | `System.Web.Storage.Ext` | `Store.Put`, `Store.Get` |
| read and write files in a browser program | `System.IO` | `$P:` beside the page (read only), `$D:` its own storage |
| ask the person for a file, give them one | `System.Web.Storage.Ext` | `Files.Pick`, `Files.PickMany`, `Files.Download` |
| talk with a server over an open line, from a page | `System.Web.Socket.Ext` | `Socket.Send`, `Socket.Receive`, `Socket.TryReceive` |
| the camera and the microphone, in a page | `System.Web.Media.Ext` | `CameraRes.Texture`, `MicrophoneRes.Level` |
| buttons, menus, a user interface | `System.Raven.Ext`, `System.Raven.Raylib` | `res/examples/raven` |
| write a PNG | `System.PNG` | `res/examples/std/plasma.adam` |
| read or write XML | `System.XML.Ext` | its `///` text |
| fill in a text template | `System.TextTemplate` | `res/examples/std/report` |
| open a DLL or .so while running | `System.DynamicLibrary` | `res/examples/std/plugins` |
| use what a browser has, by its own names (wasm64-none-js) | `System.Web.DOM`, `System.Web.Canvas`, `System.Web.Fetch` ... | `document`, `window`, `CanvasRenderingContext2D` |
| reach the page from a browser program (wasm64-none-js) | `System.JS` | `JSGlobal`, `JSObject.Call`, `JSObject.Get`, `JSObject.Set`, `JSObject.New` |
| map a large file into memory | `System.MemMap` | `res/examples/std/bigfile.adam` |
| ask about the computer | `System.Machine` | `res/examples/std/sysinfo.adam` |
| TLS and certificates | `System.MbedTLS.Ext` | `res/examples/std/secure_chat.adam` |
| encrypt text or a file, guard it against changes | `System.AES`, `System.Hash` | `AESCTR`, `HMAC`, `PBKDF2`; see [Encryption](#encryption) |
| write a zip, with a password too | `System.CustomIO` | `ZipDirectoryContents`, `ZipWriter.AddFile` |
| hash, sign, base64 | `System.Hash`, `System.Sign`, `System.Base64` | their `///` text |

## Encryption

For a save file or a setting a player must not edit. In a program: `stdlib_encryption.adam` (below)

`stdlib_encryption.adam`: a player's save, encrypted with System.AES and guarded by a keyed hash of System.Hash: it opens as it was saved, and a changed one or another password is refused.

```adam
module exe stdlib_encryption;

import System.SysUtils, System.IO, System.Hash, System.AES;

const
  SALT: int64 = 16;
  KEY: int64 = 32;
  TAG: int64 = 32;
  // The more rounds, the longer each guess at a password takes
  ROUNDS: int64 = 20000;

// ACount bytes of ABytes from AFrom on
func Part(const ABytes: ByteArray; const AFrom: int64; const ACount: int64): ByteArray;
var
  LPart: ByteArray;
  LI: int64;
begin
  setlength(LPart, ACount);
  for LI := 0 to ACount - 1 do
    LPart[LI] := ABytes[AFrom + LI];
  end;
  return LPart;
end;

// The bytes of AText
func BytesOf(const AText: string): ByteArray;
var
  LBytes: ByteArray;
  LI: int64;
begin
  setlength(LBytes, len(AText));
  for LI := 0 to len(AText) - 1 do
    LBytes[LI] := uint8(AText[LI]);
  end;
  return LBytes;
end;

// ABytes encrypted or decrypted (the same call does both) under the keys a password and a salt
// give, and the keyed hash of the encrypted ones
func Lock(const APassword: string; const ASalt: ByteArray; const ABytes: ByteArray;
  const AEncrypted: bool; var ATag: ByteArray): ByteArray;
var
  LKeys: ByteArray;
  LCounter: ByteArray;
  LResult: ByteArray;
begin
  // One key to encrypt, another for the hash
  LKeys := PBKDF2(HashKind.SHA256, BytesOf(APassword), ASalt, ROUNDS, KEY * 2);
  setlength(LCounter, 16);
  LResult := ABytes;
  AESCTRCrypt(Part(LKeys, 0, KEY), LCounter, LResult);
  if AEncrypted then
    ATag := HMAC(HashKind.SHA256, Part(LKeys, KEY, KEY), ABytes);
  else
    ATag := HMAC(HashKind.SHA256, Part(LKeys, KEY, KEY), LResult);
  end;
  return LResult;
end;

// A save: a new salt, the encrypted text, its hash
func Save(const APassword: string; const AText: string): ByteArray;
var
  LSalt: ByteArray;
  LText: ByteArray;
  LTag: ByteArray;
  LSaved: ByteArray;
  LI: int64;
begin
  SecureRandomBytes(SALT, LSalt);
  LText := Lock(APassword, LSalt, BytesOf(AText), false, LTag);
  setlength(LSaved, SALT + len(LText) + TAG);
  for LI := 0 to SALT - 1 do
    LSaved[LI] := LSalt[LI];
  end;
  for LI := 0 to len(LText) - 1 do
    LSaved[SALT + LI] := LText[LI];
  end;
  for LI := 0 to TAG - 1 do
    LSaved[SALT + len(LText) + LI] := LTag[LI];
  end;
  return LSaved;
end;

// The text of a save; false when it was changed or the password is another
func Open(const APassword: string; const ASaved: ByteArray; var AText: string): bool;
var
  LText: ByteArray;
  LTag: ByteArray;
  LCount: int64;
begin
  AText := "";
  LCount := len(ASaved) - SALT - TAG;
  if LCount < 0 then
    return false;
  end;
  LText := Lock(APassword, Part(ASaved, 0, SALT), Part(ASaved, SALT, LCount), true, LTag);
  // The hash first: what does not fit is never used
  if DigestToHex(LTag) <> DigestToHex(Part(ASaved, SALT + LCount, TAG)) then
    return false;
  end;
  AText := StringFromBytes(LText, 0, LCount);
  return true;
end;

var
  GSaved: ByteArray;
  GText: string;

begin
  GSaved := Save("open sesame", "level=7 coins=120 name=Ada");
  println("saved: {} bytes, the word coins is in them: {}", len(GSaved),
    IndexOf("coins", StringFromBytes(GSaved, 0, len(GSaved)), 0) >= 0);
  if Open("open sesame", GSaved, GText) then
    println("opened: {}", GText);
  end;

  GSaved[20] := uint8(GSaved[20] xor 1);
  if not Open("open sesame", GSaved, GText) then
    println("changed by one bit: refused");
  end;
  GSaved[20] := uint8(GSaved[20] xor 1);
  if not Open("let me in", GSaved, GText) then
    println("another password: refused");
  end;
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
saved: 74 bytes, the word coins is in them: false
opened: level=7 coins=120 name=Ada
changed by one bit: refused
another password: refused
```

- A key never comes straight from a password: `PBKDF2(HashKind.SHA256, password, salt, 20000, 64)` gives 32 bytes for
  the cipher and 32 for the hash.
- A new salt from `SecureRandomBytes` for every save, stored in front of it. The same key and counter for two texts
  gives both away.
- `AESCTRCrypt` has no idea of a wrong key: it gives garbage and returns true. Compare the `HMAC` first, use the text
  after.
- The same call encrypts and decrypts; there is no Decrypt.
- For assets you need none of this: `auto = true` and a pack password encrypt the `.rez` ([projects](projects.md)).

## Text

In a program: `text_work.adam` (below)

`text_work.adam`: everyday work on text with System.SysUtils: trim, split, join, find, cut, replace, change case, and numbers to and from text. A position counts from 0, and a text not found is -1.

```adam
module exe text_work;

import System.SysUtils;

var
  GText: string;
  GParts: StringArray;
  GNumber: int64;

begin
  GText := Trim("  red,green,blue  ");
  GParts := SplitString(GText, ",");
  println("{} parts: {}", len(GParts), JoinStrings(GParts, "|"));

  println("green starts at {}, pink at {}", IndexOf("green", GText, 0), IndexOf("pink", GText, 0));
  println("the first three letters: {}", Substring(GText, 0, 3));
  println("{}", UpperCase(GText));
  println("{}", ReplaceStr(GText, ",", ";"));

  if TryStrToInt("42", GNumber) then
    println("{} plus one is {}", GNumber, GNumber + 1);
  end;
  println("\"4x\" is no number, so {} is taken", StrToIntDef("4x", 7));

  // FormatStr gives as a string what println would write
  GText := FormatStr("{:.2f}", 3.14159);
  println("pi is about {}", GText);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
3 parts: red|green|blue
green starts at 4, pink at -1
the first three letters: red
RED,GREEN,BLUE
red;green;blue
42 plus one is 43
"4x" is no number, so 7 is taken
pi is about 3.14
```

```text
import System.SysUtils;

func Trim(const AText: string): string
func TrimLeft(const AText: string): string
func TrimRight(const AText: string): string
func SplitString(const AText: string; const ADelimiters: string): StringArray
func JoinStrings(const AList: StringArray; const ASeparator: string; const AFirst: int64; const ACount: int64): string
func JoinStrings(const AList: StringArray; const ASeparator: string): string
func Substring(const AText: string; const AFrom: int64; const ACount: int64): string
func IndexOf(const ASubText: string; const AText: string; const AFrom: int64): int64
func ReplaceStr(const AText: string; const AFromText: string; const AToText: string): string
func StartsStr(const ASubText: string; const AText: string): bool
func StartsText(const ASubText: string; const AText: string): bool
func EndsStr(const ASubText: string; const AText: string): bool
func UpperCase(const AText: string): string
func LowerCase(const AText: string): string
func StringOfChar(const AChar: char; const ACount: int64): string
func TryStrToInt(const AText: string; var AValue: int64): bool
func StrToIntDef(const AText: string; const ADefault: int64): int64
func TryStrToFloat(const AText: string; var AValue: float64): bool
func IntToStr(const AValue: int64): string
func IntToHex(const AValue: uint64; const AMinDigits: int32): string
func FloatToStr(const AValue: float64): string
func BoolToStr(const AValue: bool): string
func SortStrings(var AList: StringArray)
func UTF8Length(const AText: string): int64
func DecodeUTF8Char(const AText: string; var AIndex: int64): uint32
```

`StartsText` ignores case, `StartsStr` does not. `len` and every position count bytes; `UTF8Length`
counts characters.

## Files and folders

In a program: `files_folders.adam` (below)

`files_folders.adam`: folders and paths: a folder made with its parents, the files in it listed and picked by extension, a path taken apart, and the folder removed.

```adam
module exe files_folders;

import System.SysUtils, System.IO;

var
  GRoot: string;
  GFolder: string;
  GFiles: StringArray;
  GAll: StringArray;
  GI: int64;

begin
  GRoot := TempDir() + "/adam_files_folders";
  GFolder := GRoot + "/one/two";
  if not ForceDirectories(GFolder) then
    println("could not make {}", GFolder);
    return 1;
  end;
  WriteAllText(GFolder + "/a.txt", "a");
  WriteAllText(GFolder + "/b.txt", "b");
  WriteAllText(GFolder + "/c.log", "c");

  // GetFiles gives the names alone, in a fixed order
  if GetFiles(GFolder, GAll) then
    for GI := 0 to len(GAll) - 1 do
      if ExtractFileExt(GAll[GI]) = ".txt" then
        setlength(GFiles, len(GFiles) + 1);
        GFiles[len(GFiles) - 1] := GAll[GI];
      end;
    end;
  end;
  println("{} text files: {}", len(GFiles), JoinStrings(GFiles, ", "));

  println("name {}, extension {}, as a backup {}", ExtractFileName(GFolder + "/b.txt"),
    ExtractFileExt("b.txt"), ChangeFileExt("b.txt", ".bak"));

  // true: everything inside goes first
  RemoveDir(GRoot, true);
  println("folder still there: {}", DirectoryExists(GRoot));
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
2 text files: a.txt, b.txt
name b.txt, extension .txt, as a backup b.bak
folder still there: false
```

```text
import System.IO;

func FileExists(const APath: string): bool
func DirectoryExists(const APath: string): bool
func FileSize(const APath: string): int64
func ReadAllText(const APath: string; var AText: string): bool
func WriteAllText(const APath: string; const AText: string): bool
func ReadAllBytes(const APath: string; var ABytes: ByteArray): bool
func WriteAllBytes(const APath: string; const ABytes: ByteArray): bool
func DeleteFile(const APath: string): bool
func RenameFile(const AOldPath: string; const ANewPath: string): bool
func CopyFile(const ASourcePath: string; const ATargetPath: string; const AOverwrite: bool): bool
func ForceDirectories(const APath: string): bool
func GetFiles(const ADir: string; var AList: StringArray): bool
func GetFiles(const ADir: string; const AMask: string; const ARecursive: bool; var AList: StringArray): bool
func GetDirectories(const ADir: string; var AList: StringArray): bool
func RemoveDir(const APath: string): bool
func RemoveDir(const APath: string; const ARecursive: bool): bool
func TempDir(): string
func ExeDir(): string
func CurrentDir(): string
func GetEnvironmentVariable(const AName: string): string
func Delay(const AMilliseconds: int32)
```

```text
import System.SysUtils;

func ExtractFileName(const APath: string): string
func ExtractFileDir(const APath: string): string
func ExtractFileExt(const APath: string): string
func ChangeFileExt(const APath: string; const AExt: string): string
```

Write `/` between folders: it works on every target. A path that starts with `$P:` is in the program's
own folder. To add a line to a file, read it, append and write it back, or open it with `System.CustomIO`.

## Dates and patterns

In programs: `stdlib_dates.adam` (below) and `stdlib_regex.adam` (below)

`stdlib_dates.adam`: dates and times with System.DateTime: a day made, moved on and written, a text read, and the time between two moments.

```adam
module exe stdlib_dates;

import System.DateTime;

var
  GNow: DateTime;
  GTrain: DateTime;
  GWait: Duration;
  GRead: DateTime;

begin
  // Now() is this moment; a fixed one gives the same output every time
  GNow := DateTime.Local(2026, 12, 27, 14, 5);
  println("{}", GNow.Format("dddd d MMMM yyyy, HH:mm"));
  println("a month on: {}", GNow.AddMonths(1).Format("yyyy-MM-dd"));
  println("31 January and a month: {}", DateTime.UTC(2026, 1, 31).AddMonths(1).Format("yyyy-MM-dd"));

  GTrain := GNow + Hours(1) + Minutes(30);
  GWait := GTrain - GNow;
  println("the train leaves in {} hours", GWait.TotalHours);

  if DateTime.TryParse("31.12.2026", "dd.MM.yyyy", GRead) then
    println("read: {}, day {} of the year", GRead.Format("yyyy-MM-dd"), GRead.DayOfYear);
  end;
  if not DateTime.TryParse("30.02.2026", "dd.MM.yyyy", GRead) then
    println("not a date");
  end;
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
Sunday 27 December 2026, 14:05
a month on: 2027-01-27
31 January and a month: 2026-02-28
the train leaves in 1.5 hours
read: 2026-12-31, day 365 of the year
not a date
```

`stdlib_regex.adam`: text searched, taken apart and changed with System.Regex, and a pattern that cannot be read.

```adam
module exe stdlib_regex;

import System.SysUtils, System.Regex;

var
  GDate: Regex;
  GFound: RegexMatch;
  GWords: array of RegexMatch;
  GPattern: Regex;
  GWhy: string;

begin
  GDate := Regex.Compile("(?<year>\\d{4})-(?<month>\\d\\d)");
  GFound := GDate.Find("due 2026-12-27");
  if GFound.Found then
    println("year {}, month {}", GFound.Group("year"), GFound.Group("month"));
  end;

  GWords := Regex.Compile("\\w+").FindAll("one more tea");
  println("{} words, the last is {}", len(GWords), GWords[len(GWords) - 1].Text);

  println("{}", Regex.Compile("(\\w+)@(\\w+)").Replace("ada@home", "$2: $1"));
  println("{}", JoinStrings(Regex.Compile("\\s*,\\s*").Split("a , b,c"), "|"));

  // A pattern a user typed: asked, not raised
  if not Regex.TryCompile("(", GPattern, GWhy) then
    println("cannot be read: {}", GWhy);
  end;
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
year 2026, month 12
3 words, the last is tea
home: ada
a|b|c
cannot be read: the pattern '(' at 0: a ( that never closes
```

```text
import System.DateTime;

func Now(): DateTime
type DateTime = object   (some of its members)
  static method UTC(const AYear: int64; const AMonth: int64; const ADay: int64; const AHour: int64 = 0; const AMinute: int64 = 0; const ASecond: int64 = 0; const AMicrosecond: int64 = 0): DateTime
  static method Local(const AYear: int64; const AMonth: int64; const ADay: int64; const AHour: int64 = 0; const AMinute: int64 = 0; const ASecond: int64 = 0; const AMicrosecond: int64 = 0): DateTime
  const method Format(const APattern: string): string
  static method TryParse(const AText: string; const APattern: string; var AValue: DateTime; const AZone: ZoneKind = ZoneKind.Local): bool
  const method ToISO(): string
  static method TryParseISO(const AText: string; var AValue: DateTime): bool
  const method AddDays(const ACount: int64): DateTime
  const method AddMonths(const ACount: int64): DateTime
func Days(const ACount: int64): Duration
func Hours(const ACount: int64): Duration
func Minutes(const ACount: int64): Duration
func Seconds(const ACount: int64): Duration
```

```text
import System.Regex;

type Regex = object   (some of its members)
  static method Compile(const APattern: string; const AOptions: RegexOptions = []): Regex
  static method TryCompile(const APattern: string; var ARegex: Regex; var AError: string; const AOptions: RegexOptions = []): bool
  const method IsMatch(const AText: string): bool
  const method Find(const AText: string; const AFrom: int64 = 0): RegexMatch
  const method FindAll(const AText: string): array of RegexMatch
  const method Replace(const AText: string; const AWith: string): string
  const method Replace(const AText: string; const AWith: RegexReplacer): string
  const method Split(const AText: string): StringArray
  static method Escape(const AText: string): string
```

A pattern is a string, so its `\` is written `\\`: `"\\d+"`.

## Lists, maps and sets

In a program: `stdlib_collections.adam` (below)

`stdlib_collections.adam`: System.Collections from the standard library: a List of words counted into a Map, then the list sorted in place.

```adam
module exe stdlib_collections;

import System.Collections;

var
  GWords: List<string>;
  GCounts: Map<string, int64>;
  GWord: string;
  GSeen: int64;

begin
  GWords.Add("pear");
  GWords.Add("apple");
  GWords.Add("apple");
  // Over a List: its items
  for GWord in GWords do
    if not GCounts.TryGet(GWord, GSeen) then
      GSeen := 0;
    end;
    GCounts[GWord] := GSeen + 1;
  end;
  println("{} words, {} kinds", GWords.Count, GCounts.Count);
  // Over a Map: its keys, in the order first put
  for GWord in GCounts do
    println("{} {}", GWord, GCounts[GWord]);
  end;
  GWords.Sort();
  println("sorted: {} {} {}", GWords[0], GWords[1], GWords[2]);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
3 words, 2 kinds
pear 1
apple 2
sorted: apple apple pear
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
type Set<T> = object
  property Count: int64 read
  method Add(const AItem: T): bool
  const method Has(const AItem: T): bool
  method Remove(const AItem: T): bool
  method Clear()
  const method Items(): array of T
  const method Each(): array of T
```

`LList[5]` past the end raises. `Get` raises for a key the map does not hold; `TryGet` does not.

## Settings: JSON and TOML

In a program: `settings_read.adam` (below)

`settings_read.adam`: values read from TOML and from JSON text, a missing one met without an error. ParseFile and LoadFromFile read the same from a file.

```adam
module exe settings_read;

import System.TOML.Ext, System.JSON.Ext;

const
  SETTINGS: string = "[window]\ntitle = \"My Game\"\nwidth = 1280\n";
  SCORES: string = "{\"player\": \"Ann\", \"scores\": [10, 25]}";

var
  GDoc: TOMLDocument;
  GTitle: string;
  GWidth: int64;
  GHeight: int64;
  GJSON: JSON;

begin
  if not GDoc.ParseText(SETTINGS, "settings.toml") then
    println("{}", GDoc.ErrorText());
    return 1;
  end;
  if GDoc.GetString("window.title", GTitle) and GDoc.GetInt64("window.width", GWidth) then
    println("{} is {} wide", GTitle, GWidth);
  end;
  if not GDoc.GetInt64("window.height", GHeight) then
    GHeight := 720;
    println("no height given: {}", GHeight);
  end;

  if not GJSON.Parse(SCORES) then
    println("{}", GJSON.ErrorText());
    return 1;
  end;
  println("{} scored {}", GJSON.Get("player").AsString(), GJSON.Get("scores[1]").AsInt64());
  println("has a team: {}", GJSON.Has("team"));
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
My Game is 1280 wide
no height given: 720
Ann scored 25
has a team: false
```

```text
import System.JSON.Ext;

type JSON = object   (some of its members)
  method Parse(const AText: string): bool
  method LoadFromFile(const APath: string): bool
  const method ErrorText(): string
  const method Has(const APath: string): bool
  const method Has(const APath: string; const ALiteral: bool): bool
  const method Get(const APath: string): JSON
  const method Get(const APath: string; const ALiteral: bool): JSON
  const method AsString(): string
  const method AsString(const ADefault: string): string
  const method AsInt64(): int64
  const method AsInt64(const ADefault: int64): int64
  const method AsDouble(): float64
  const method AsDouble(const ADefault: float64): float64
  const method AsBoolean(): bool
  const method AsBoolean(const ADefault: bool): bool
  method Add(const AKey: string; const AValue: string): JSON
  method Add(const AKey: string; const AValue: int32): JSON
  method Add(const AKey: string; const AValue: int64): JSON
  method Add(const AKey: string; const AValue: uint32): JSON
  method Add(const AKey: string; const AValue: uint64): JSON
  method Add(const AKey: string; const AValue: float64): JSON
  method Add(const AKey: string; const AValue: bool): JSON
  method Add(const AKey: string; const AValue: JSON): JSON
  method Add(const AValue: string): JSON
  method Add(const AValue: int32): JSON
  method Add(const AValue: int64): JSON
  method Add(const AValue: uint32): JSON
  method Add(const AValue: uint64): JSON
  method Add(const AValue: float64): JSON
  method Add(const AValue: bool): JSON
  method Add(const AValue: JSON): JSON
  const method ToString(): string
  const method ToPrettyString(): string
  const method ToPrettyString(const AIndent: int32): string
```

```text
import System.TOML.Ext;

type TOMLDocument = object   (some of its members)
  method ParseText(const AText: string; const ASourceName: string): bool
  method ParseFile(const APath: string): bool
  const method ErrorText(): string
  method GetString(const APath: string; var AValue: string): bool
  method GetInt64(const APath: string; var AValue: int64): bool
  method GetBool(const APath: string; var AValue: bool): bool
  method Count(const APath: string; var ACount: int64): bool
```

## Time and other programs

In a program: `process_time.adam` (below)

`process_time.adam`: a program run from a program, its output taken as text and its exit code read, and the time that took. It runs itself, so it needs nothing else installed.

```adam
module exe process_time;

import System.SysUtils, System.Process, System.Diagnostics;

var
  GWatch: Stopwatch;
  GOutput: string;
  GCode: uint32;

begin
  // Started with an argument it is the child
  if paramcount() > 0 then
    println("{} from the child", paramstr(1));
    return 3;
  end;

  GWatch := StartNew();
  if not RunProcess(ProgramFilePath(), ["hello"], ".", GOutput, GCode) then
    println("it could not be started");
    return 1;
  end;
  GWatch.Stop();
  println("the child wrote: {}", Trim(GOutput));
  println("its exit code: {}", GCode);
  println("time was measured: {}", GWatch.ElapsedMilliseconds() >= 0);
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
the child wrote: hello from the child
its exit code: 3
time was measured: true
```

```text
import System.Process;

func RunProcess(const AExe: string; const AArgs: StringArray; const AWorkDir: string; var AOutput: string; var AExitCode: uint32): bool
func RunProcess(const AExe: string; const AArgs: StringArray; const AWorkDir: string; var AOutput: string; var AErrors: string; var AExitCode: uint32): bool
func RunAttached(const AExe: string; const AArgs: StringArray; const AWorkDir: string; var AExitCode: uint32): bool
func StartProgram(const AExe: string; const AArgs: StringArray; const AWorkDir: string): bool
```

```text
import System.Math;

func Sqrt(const AValue: float64): float64
func Sqrt(const AValue: float32): float32
func Power(const ABase: float64; const AExponent: float64): float64
func Power(const ABase: float32; const AExponent: float32): float32
func Round(const AValue: float64): int64
func Round(const AValue: float32): int64
func Trunc(const AValue: float64): int64
func Trunc(const AValue: float32): int64
func Floor(const AValue: float64): int64
func Floor(const AValue: float32): int64
func Ceil(const AValue: float64): int64
func Ceil(const AValue: float32): int64
func Abs(const AValue: float64): float64
func Abs(const AValue: float32): float32
func Abs(const AValue: int64): int64
func Abs(const AValue: int32): int32
func Min(const AA: float64; const AB: float64): float64
func Min(const AA: float32; const AB: float32): float32
func Min(const AA: int64; const AB: int64): int64
func Min(const AA: int32; const AB: int32): int32
func Max(const AA: float64; const AB: float64): float64
func Max(const AA: float32; const AB: float32): float32
func Max(const AA: int64; const AB: int64): int64
func Max(const AA: int32; const AB: int32): int32
func Clamp(const AValue: float64; const AMin: float64; const AMax: float64): float64
func Clamp(const AValue: float32; const AMin: float32; const AMax: float32): float32
func Clamp(const AValue: int64; const AMin: int64; const AMax: int64): int64
func Clamp(const AValue: int32; const AMin: int32; const AMax: int32): int32
func RandomInt(const AMin: int32; const AMax: int32): int32
func RandomInt(const AMin: int64; const AMax: int64): int64
func RandomFloat(const AMin: float64; const AMax: float64): float64
func RandomFloat(const AMin: float32; const AMax: float32): float32
func Randomize()
```

```text
import System.Console;

type LineEditor = object   (some of its members)
  method ReadLine(const APrompt: string; var ALine: string): bool
func ReadKey(): string
func WriteText(const AText: string)
func SetForegroundColor(const AColor: TextColor)
func SetForegroundColor(const AColor: RGB)
func ResetFormat()
func ClearScreen()
```

## Every unit

A name ending in `.C` is a C library under its own names; `.Ext` beside it is the Adam way to use it.
Prefer `.Ext`. A library in the box is linked into your program: nothing ships beside it.

| Unit | What it is for |
| --- | --- |
| `System.AES` | the AES block cipher (FIPS 197) and CTR mode (SP 800-38A), written in Adam |
| `System.Base64` | Base64 (RFC 4648 sec 4, the standard alphabet with '=' padding), written in Adam |
| `System.Bench` | micro-benchmarks |
| `System.Collections` | the generic containers, each a value a program declares for any element type |
| `System.Console` | the program's console |
| `System.Curl.C` | the C API of libcurl |
| `System.Curl.Ext` | HTTP and HTTPS requests in Adam, over libcurl's C API (System.Curl.C), its TLS by Mbed TLS |
| `System.CustomIO` | streams that work like SDL3's custom IO streams, written in Adam |
| `System.DWARF` | the DWARF debugging format's own names (dwarf.h), each once |
| `System.DateTime` | dates, times and the time between them |
| `System.Diagnostics` | timing |
| `System.DynamicLibrary` | a shared library loaded while the program runs |
| `System.ELF` | the ELF file format's own names (elf.h), each once |
| `System.Hash` | message digests |
| `System.HookABI` | link-time hooks of C functions |
| `System.HookIO` | C's file calls on Adam streams |
| `System.HookIO.Core` | what every HookIO platform unit shares |
| `System.IO` | files, folders, paths and the clock, the same on every target |
| `System.JS` | JavaScript's values in a WebAssembly program |
| `System.JSON.C` | the C API of yyjson |
| `System.JSON.Ext` | JSON documents in Adam, over yyjson's C API (System.JSON.C), with a fluent surface |
| `System.LibC.C` | the pure C routines of libc.a, Adam's own C library |
| `System.Linux` | glibc's POSIX declarations for Adam's x86_64-linux-gnu units |
| `System.Machine` | the machine a program runs on, the same on every target |
| `System.Math` | the maths a program reaches for beside the language's own operators |
| `System.MbedTLS.C` | the C API of Mbed TLS |
| `System.MbedTLS.Ext` | keys, certificates and TLS connections in Adam, over Mbed TLS's C API (System.MbedTLS.C) |
| `System.MemMap` | memory straight from the operating system, page by page, with its access rights set by the program |
| `System.Minizip.C` | minizip's C API |
| `System.PNG` | PNG files written in Adam (ISO/IEC 15948, the W3C PNG specification) |
| `System.Pack` | release and backup zips from a TOML pack spec, for any Adam developer, written in Adam, Unix file modes kept |
| `System.Process` | running other programs, the same on every target |
| `System.Raven.C` | Raven's C API |
| `System.Raven.Ext` | Raven, a GUI library in C11 (widgets, layout panels, themes, XML-described windows, text input, menus, dialogs), as Adam objects over its C API |
| `System.Raven.Raylib` | a Raven user interface inside a raylib program |
| `System.Raylib.C` | raylib's C API |
| `System.Raylib.Ext` | raylib as Adam objects, over System.Raylib.C |
| `System.Reflection` | what `::` answers while the program runs |
| `System.Regex` | regular expressions, written in Adam |
| `System.ResData` | the files a build added with @addresdata, read back by key |
| `System.Sign` | digital signatures in Adam |
| `System.SysUtils` | Adam's OS-free utilities |
| `System.TOML.C` | the C API of tomlc17 |
| `System.TOML.Ext` | TOML documents in Adam, over tomlc17's C API (System.TOML.C) |
| `System.TextTemplate` | a text template engine for any kind of text |
| `System.Wasm64` | What a wasm64 program asks of its host, for the std |
| `System.Web.AI` | the browser's own API by its own names |
| `System.Web.Audio` | the browser's own API by its own names |
| `System.Web.Audio.Ext` | sound in a web page |
| `System.Web.CSS` | the browser's own API by its own names |
| `System.Web.Canvas` | the browser's own API by its own names |
| `System.Web.Canvas.Ext` | drawing in two dimensions in a web page |
| `System.Web.Codecs` | the browser's own API by its own names |
| `System.Web.Credentials` | the browser's own API by its own names |
| `System.Web.Crypto` | the browser's own API by its own names |
| `System.Web.DOM` | the browser's own API by its own names |
| `System.Web.DOM.Ext` | a web page as a program's own interface |
| `System.Web.Devices` | the browser's own API by its own names |
| `System.Web.Extensions` | the browser's own API by its own names |
| `System.Web.Fetch` | the browser's own API by its own names |
| `System.Web.Fetch.Ext` | files and services over the network, from a web page |
| `System.Web.Input` | the browser's own API by its own names |
| `System.Web.Input.Ext` | what a person does in a window of a web page |
| `System.Web.Media` | the browser's own API by its own names |
| `System.Web.Media.Ext` | the camera and the microphone, in a web page |
| `System.Web.Payment` | the browser's own API by its own names |
| `System.Web.Performance` | the browser's own API by its own names |
| `System.Web.RTC` | the browser's own API by its own names |
| `System.Web.Reporting` | the browser's own API by its own names |
| `System.Web.SVG` | the browser's own API by its own names |
| `System.Web.Sensors` | the browser's own API by its own names |
| `System.Web.ServiceWorkers` | the browser's own API by its own names |
| `System.Web.Socket` | the browser's own API by its own names |
| `System.Web.Socket.Ext` | a line to a server that stays open, and both ends say something when they want to |
| `System.Web.Speech` | the browser's own API by its own names |
| `System.Web.Storage` | the browser's own API by its own names |
| `System.Web.Storage.Ext` | what a page keeps between two visits, a high score, a setting, a name, and the person's own files |
| `System.Web.Video.Ext` | videos in a web page, drawn as pictures are |
| `System.Web.Wasm` | the browser's own API by its own names |
| `System.Web.WebGL` | the browser's own API by its own names |
| `System.Web.WebGL.Ext` | drawing in three dimensions and with shaders in a web page |
| `System.Web.WebGPU` | the browser's own API by its own names |
| `System.Web.WebGPU.Ext` | the graphics card in a web page |
| `System.Web.Window` | the browser's own API by its own names |
| `System.Web.Window.Ext` | a window in a web page |
| `System.Web.XR` | the browser's own API by its own names |
| `System.Windows` | Adam's Windows layer |
| `System.Windows.Debug` | the Win32 debugging API, declared for Adam (x86_64-windows-gnu only) |
| `System.Windows.SDK` | the Windows SDK's own declarations, each once, with no code and no `external` |
| `System.XML.C` | the C API of libxml2 |
| `System.XML.Ext` | XML documents in Adam, over libxml2's C API (System.XML.C), as easy to use as System.JSON |
| `System.Zlib.C` | zlib's C API |
| `System.Zlib.Ext` | deflate, inflate and crc32 in Adam, over zlib's C API (System.Zlib.C) |
| `System.pl_mpeg.C` | pl_mpeg's C API |

Using one, zlib, in `vendor_zlib.adam` (below):

`vendor_zlib.adam`: System.Zlib.Ext, the Adam API over the vendored zlib: 1000 bytes packed as gzip and unpacked again, with zlib linked into the program from res/libs/vendor on both targets.

```adam
module exe vendor_zlib;

import System.SysUtils, System.Zlib.Ext;

// True when both arrays hold the same bytes
func Same(const AFirst: ByteArray; const ASecond: ByteArray): bool;
var
  LI: int64;
begin
  if len(AFirst) <> len(ASecond) then
    return false;
  end;
  for LI := 0 to len(AFirst) - 1 do
    if AFirst[LI] <> ASecond[LI] then
      return false;
    end;
  end;
  return true;
end;

var
  GData: ByteArray;
  GPacked: ByteArray;
  GBack: ByteArray;
  GError: string;
  GI: int64;

begin
  setlength(GData, 1000);
  for GI := 0 to 999 do
    GData[GI] := uint8(GI mod 10);
  end;
  if ZlibDeflate(GData, ZlibFormat.Gzip, 9, GPacked, GError) then
    println("packed smaller: {}", len(GPacked) < len(GData));
  end;
  if ZlibInflate(GPacked, ZlibFormat.Gzip, GBack, GError) then
    println("same bytes back: {}", Same(GData, GBack));
  end;
end.
```

Output on x86_64-windows-gnu and x86_64-linux-gnu:

```text
packed smaller: true
same bytes back: true
```

More libraries come as packages: [projects.md](projects.md).

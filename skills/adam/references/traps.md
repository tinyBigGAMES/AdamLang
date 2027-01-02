<!-- Written for Adam 0.9.0. Generated: an edit here is lost at the next release. -->

# What compiles and surprises

| You write | What happens | Write instead |
| --- | --- | --- |
| `println("%d", LCount);` | prints `%d`: a value with no `{}` is dropped and nothing is reported | `println("{}", LCount);` |
| `println("{} items");` with nothing after it | refused, SM0502 | one `{}` for each value, `{{` for a brace |
| `LTotal / 2` in an int64 | `/` is always a float64, so it is refused | `LTotal div 2` |
| `len("é")` | 2: bytes, not characters | `UTF8Length` of `System.SysUtils` |
| `LText[0] = "a"` | refused: `LText[0]` is a `char` | `LText[0] = 'a'` |
| `int64(3.9)` | 3: a cast cuts, it does not round | `Round` of `System.Math` |
| a method written again in a derived object | the old one still runs through a `ref` to the base | `virtual` on the first, `override` on the second |
| `defer` inside an `if` or a loop | it runs when that `if` or that pass ends, not at the routine's end | put it in the routine's own body |
| closures made in a `for` loop | all of them see the loop variable's last value | make each in a routine that takes it as a parameter |
| `@addlibrarypath "libs";` | the folder is looked for where `adam` was started, not beside the source | `@addlibrarypath "$R:libs";` in a project |
| two objects holding each other by `ref` | neither ever ends | `weak` on the one that looks back |
| `+=` on a shared variable in `for parallel` | some additions are lost, with no message | `atomicadd` |
| a `//` comment ending in `\` | the next line joins the comment | end the comment with another character |
| `ReadAllText("notes.txt", LText)` as a statement | a failure passes unseen: the text is just empty | `if not ReadAllText(..) then` |
| a relative path | it is in the folder the program was started from | `$P:` before it for the program's own folder |
| `Halt(1)` inside a `guard` | the program ends at once: `finally` and `except` do not run | `return` or `raise` |

## Where the compiler points

- `else if` compiles as an `if` inside the `else`, so it needs one more `end;`. When that is missing,
  the error comes at the last line of the file.
- An unknown word at the start of a line (`elseif`, `break`) is reported as "not declared": it is not
  Adam's word for it. See the table in [SKILL.md](../SKILL.md).
- A name used above its declaration is SM0002: move the routine up, or announce it with `forward`.

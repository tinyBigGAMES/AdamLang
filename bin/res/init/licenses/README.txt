How adam init's license templates work

adam init <name> package --license <id> --id <id> --author <name> writes the
package's LICENSE from the file here named <id>.txt, where <id> is the
license's SPDX identifier (https://spdx.org/licenses/), spelled exactly as the
file is named: MIT.txt is --license MIT. The same id goes into the package's
project.toml ([package] license).

Two fields are filled in, everywhere they appear in the text:

  {year}    the year adam init runs (four digits)
  {author}  what --author gave, as typed

Nothing else in the text is changed. A license whose text names no copyright
holder (MPL-2.0) has no field and is written as it is.

To offer another license: save its text here as <SPDX id>.txt (UTF-8), with
{year} and {author} where its copyright line goes. adam init lists the
licenses it knows from the files in this folder, so the new one shows up in
its message with no change to adam. This file (README.txt) is never a license.

A license may also be a folder here, named for its SPDX expression, like
"MPL-2.0 WITH AdditionRef-Adam-Runtime-Exception" (Adam's own license):
--license takes the expression exactly as the folder is named. The folder
holds:

  LICENSE.txt  the license's text, written as LICENSE ({year} and {author}
               filled in as above)
  notice.txt   optional: the lines the package's two .adam files carry in
               their header under the SPDX line (a blank line stays blank)
  any other    copied as is to the package's root and named in its
               project.toml [package] paths (RUNTIME-EXCEPTION.md)

Only files sit in the folder, never a subfolder, and none may be named like
the package's own files (project.toml, LICENSE, src, tests, examples, docs).
A folder wins over a <id>.txt of the same id.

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

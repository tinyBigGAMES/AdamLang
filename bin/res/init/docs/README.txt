How adam init's docs templates work

adam init <name> <exe|dll|lib> writes the new project's docs/<name>.md from
project.md here; adam init <name> package writes the new package's from
package.md, and the package's project.toml publishes the docs folder with it.

These fields are filled in, everywhere they appear in the text:

  {name}         the project's or the package's name
  {type}         exe, dll, lib or package
  {description}  what --description gave (a package's; empty for a project)

Nothing else in the text is changed. Edit a template to change what every new
project starts with; there is nothing to rebuild. A template that is missing
is an error, and nothing is made. This file (README.txt) is never a template.

# {name}

{description}

> This folder holds the documentation of {name}, written in Markdown. This page is a starter:
> put your own words in each section, and drop any section you do not need. When a topic grows,
> give it a page of its own beside this one and link to it from here.

- [Purpose](#purpose)
- [Use cases](#use-cases)
- [Getting started](#getting-started)
- [How it works](#how-it-works)
- [How to use it](#how-to-use-it)

## Purpose

What problem does {name} solve, and for whom? Say it the way you would tell a friend.

## Use cases

When is {name} the right choice, and when is it not? A few real situations say more than a list of features.

## Getting started

Once {name} is published, a project adds it by its name. In the project's folder:

```text
adam package add {name}
```

To use the copy on your disk, name its folder instead of {name}. Then import it:

```adam
module exe hello;

import {name};

begin
  println("2 + 3 = {}", Add(2, 3));
end.
```

`examples/hello` is this program, ready to build and run.

## How it works

The idea behind {name}, in plain words: its main parts, and what each one does for the others. Explain what a reader needs to use it well, not every line of code.

## How to use it

One short part for each thing a user can do: what it is for, then the smallest example that shows it working.

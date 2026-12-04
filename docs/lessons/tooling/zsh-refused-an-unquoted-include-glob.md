<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# zsh refused an unquoted `--include` glob

**Date:** 2026-12-04
**Category:** tooling

## What happened

A search for every place that says where the links around the hero's phone
stand was sent as:

```
grep -rnI --exclude-dir=node_modules -i -e "case study link" … <worktree> --include=*.md --include=*.ts
```

It printed one line and searched nothing:

```
(eval):1: no matches found: --include=*.md
```

It ran in a batch with three other reads, so the missing answer was one
result among four, and it was the one the rest of the work depended on: the
list of docs, comments and specs that had to change with the code.

## Why

zsh expands a glob before the command sees it, and by default a pattern
that matches no file is an error, not a literal. `--include=*.md` is a
pattern to zsh: it looked for files named `--include=<something>.md` in the
working directory, found none and stopped the whole command. bash would
have passed the text through, which is why the spelling looks right.

## The rule

- Quote every pattern meant for the tool and not for the shell:
  `--include='*.md'`, `--exclude='*.snap'`, `-name '*.ts'`.
- A search whose answer decides what else is edited is read before the
  next step. "No matches found" from the shell is not "no matches" from
  grep: the first names the pattern as its subject, the second prints
  nothing at all.

## Generalisation

An error from the shell and an empty result from the tool look alike in a
batch of outputs. When a search comes back short, read who is speaking
before taking it as the answer.

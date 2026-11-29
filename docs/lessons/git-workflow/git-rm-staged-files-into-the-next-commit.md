<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# `git rm` staged files into the next commit

**Date:** 2026-11-15
**Category:** git-workflow

## What happened

The work was to be two commits: the seed's rich text helpers, then the
mirror of the live database. Early in the session three screenshots were
removed with `git rm`, which belongs to the second commit. Later the first
commit was made the usual way:

```
git add src/seed/lexical.ts src/seed/lexical.spec.ts
git commit -F <message>
```

The commit came back with five files, not two:

```
 5 files changed, 99 insertions(+), 8 deletions(-)
 delete mode 100644 src/seed/media/fakefourrecords-desktop.webp
```

At that commit `src/seed/media.ts` still named the three deleted files, so
`src/seed/media.spec.ts` fails there. The pre-commit hook did not notice: it
runs the tests against the working tree, where the later edits were already
in place.

## Why

`git rm` deletes the file and stages the deletion in one step. `git add
<paths>` adds to the index; it does not say what else the index holds. The
commit took the whole index, and the `git status` before it, which showed
`D ` in the first column for three files, was not read.

## The rule

- When a session will make more than one commit, delete tracked files with
  plain `rm`, and stage the deletion with `git add` when its commit comes.
  `git rm` is for a deletion that goes into the very next commit.
- Before every `git commit`, read `git diff --cached --stat`. It lists
  exactly what the commit will hold; `git add <paths>` does not.
- When it has happened and nothing is pushed: `git reset --soft HEAD~1`,
  `git restore --staged <paths>` for what does not belong, and commit again.

## Generalisation

The index is state that outlives the command that changed it. A commit is
made of everything staged since the last one, so the question before
committing is "what is staged?", never "what did I just add?". A hook that
tests the working tree cannot answer it either: it proves the end state,
not the commit.

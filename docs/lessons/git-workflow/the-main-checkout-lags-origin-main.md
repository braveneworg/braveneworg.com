<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# The main checkout lags origin/main — check a file in the worktree, not there

**Date:** 2026-11-08
**Category:** git-workflow

## What happened

Before creating a worktree, a session ran `ls CONTEXT.md` in the main
checkout to see whether the repo had a glossary. It did not, so the session
created the worktree off freshly fetched `origin/main` and wrote a new
`CONTEXT.md` there with a heredoc. `git diff --stat` then showed the file
losing 74 lines: `origin/main` already had a glossary (merged by a pull
request the main checkout had never pulled), and the heredoc had replaced
it. The file was restored from `HEAD` and the new terms appended.

## Why

The main checkout is a working copy at whatever commit it was last pulled
to. The worktree is created from `origin/main` after a fetch, so it can be
ahead of the checkout by any number of merged pull requests. A fact read
from the checkout ("this file does not exist") is a fact about a stale tree,
and a write that assumes it clobbers the newer file.

## The rule

- Read the repository's state from the worktree you are about to edit,
  after it exists, never from the main checkout.
- Before writing a whole file with `Write` or a heredoc, confirm it is
  absent in that worktree (`ls` or `git show HEAD:<path>`). If it exists,
  append or edit; never replace.
- A `git diff --stat` with deletions on a file you believe you created is
  the signal: stop and `git show HEAD:<path>` before anything else.

## Generalisation

A check and the action it guards must run against the same state. When the
check ran somewhere else, or earlier, it proves nothing about the tree you
are changing now.

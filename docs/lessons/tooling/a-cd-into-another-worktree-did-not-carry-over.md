<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A cd into another worktree did not carry over

**Date:** 2026-11-27
**Category:** tooling

## What happened

One session worked across three worktrees: its own (#93) and the two
pull requests it was updating (#91, #92). A Bash call began with
`cd …/worktrees/feat-sentry` and resolved a conflict there. The next call
ran relative commands (`cat >> src/lib/AGENTS.md`, `sed -i '' … AGENTS.md`)
on the assumption that the shell was still in `feat-sentry`.

It was not. The harness keeps a `cd` only inside the session's working
directories, and returned the shell to #93's worktree. The Sentry rule was
appended to #93's guide and #93's root index was edited. A file-change
notice naming the #93 path was the only sign; `git status` in both trees
confirmed it, and `git restore` undid it before anything was committed.

## The rule

- When a session touches more than one worktree, every command names its
  tree: `git -C <abs>`, an absolute path for every file, or `cd <abs> &&`
  at the head of the same call. Never rely on a `cd` from an earlier call.
- Put `pwd` first in any call that edits by relative path, and read it.
- Before committing in any tree, read `git status` in every tree the
  session has touched: a change where none was meant is the signal.

## Generalisation

The shell's directory is state the harness owns, not the session. Where
state can be reset under you, name it in every command instead of
remembering it.

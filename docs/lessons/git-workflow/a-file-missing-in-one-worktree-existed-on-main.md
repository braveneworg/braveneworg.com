<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A file missing in one worktree already existed on `main`

**Date:** 2026-11-08
**Category:** git-workflow

## What happened

A session started in an older worktree (`feat-favicon`), checked for a
`CONTEXT.md` there, found none, and wrote one. It then created the real
worktree for the task off fresh `origin/main` and copied the file across with
`cp`. `git status` in the new worktree showed `CONTEXT.md` as **modified**,
not untracked: `main` had gained a `CONTEXT.md` since the old branch forked,
and the copy had replaced it wholesale.

## Why

An existence check answers for one checkout at one commit. A worktree that
was branched days ago says nothing about what `main` holds now. Copying a
file between worktrees with `cp` is a blind overwrite; nothing in that
command looks at the destination first.

## The rule

- Check for an existing file in the worktree you will commit from, after it
  has been created off fresh `origin/main`, not in whatever checkout the
  session happened to start in.
- Never `cp` a file into a worktree without first confirming the path is
  absent there (`git ls-files --error-unmatch <path>` exits non-zero when
  untracked). If it exists, merge into it with an edit.
- After any copy, read `git status`: a path reported `M` where you expected
  `??` means you overwrote something that was tracked.

## Generalisation

"Does this file exist?" is a question about a specific tree. Carry the answer
to another tree and it is a guess, and a guess that ends in an overwrite
destroys work you never saw.

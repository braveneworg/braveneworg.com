<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A locked worktree belongs to another session — check before editing

**Date:** 2026-11-07
**Category:** git-workflow

## What happened

A session was asked to fix the merge conflicts in PR #3. The PR branch,
`feat/bno-site`, already had a worktree at `.claude/worktrees/feat-bno-site`,
so the session worked there: wrote a spec, edited the layout, ran the gate
and committed. Only then did another session message in: that worktree was
locked for factory job 2, and its builder was about to do the same merge and
the same port in the same place.

`git worktree list` had shown the lock the whole time:

```
.claude/worktrees/feat-bno-site   8c32607 [feat/bno-site] locked
```

The word `locked` was read as noise and the work went ahead.

## Why

A worktree is a working copy, and a working copy has exactly one driver. The
factory orchestrator locks the worktree it runs a job in so that nothing else
edits, commits or merges on that branch while reviewers and the builder trade
rounds. Two sessions committing to one branch produce duplicate commits,
conflicting resolutions and a factory round that reviews work it did not
request.

The repo's rule that every edit happens in a worktree says nothing about
_whose_ worktree, and an existing worktree for the branch you need looks like
the obvious place to work. It is the opposite: a worktree that exists before
you arrive was created by someone, and if it is locked that someone is still
there.

## The rule

- **Read the lock column.** Before working in an existing worktree, run
  `git worktree list` and treat `locked` as "owned by another session, do not
  touch". `git worktree list --porcelain` prints the lock reason when one was
  given.
- **A locked worktree's branch is off limits too.** Do not commit to that
  branch from any other checkout; the owner's next push or merge will collide
  with it.
- **Hand the work over, do not duplicate it.** If the task needs that branch,
  find the owning session (`ListAgents`) and tell it what is needed, or ask the
  user which session should proceed.
- **Never work in a worktree you did not create** unless the user says so. A
  branch that needs a fix from you gets its own worktree off `origin/main` and a
  pull request, like any other change.

## Generalisation

A lock is a message from a past or concurrent actor about ownership. Tooling
prints it where you will see it, not where you will act on it, so the check has
to be deliberate: when state you are about to change already carries a mark of
ownership, find out who owns it before you add your name.

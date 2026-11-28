<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Fetching one branch left `origin/main` stale, and the worktree with it

**Date:** 2026-11-08
**Category:** git-workflow

## What happened

A new worktree was created the usual way:

```
git fetch origin main
git worktree add -b feat/frosted-strip .claude/worktrees/feat-frosted-strip origin/main
```

The fetch printed only `* branch main -> FETCH_HEAD`. `refs/remotes/origin/main`
stayed where it was, two merges behind GitHub, and the worktree started from
that stale commit. `git ls-remote origin main` showed the difference.

Moving the branch afterwards was harder than it should have been: the factory
guard blocks `git merge` and `git branch -D`, and `git reset --hard` needs an
approval. `git rebase origin/main` on the still-empty branch was what worked.

## Why

`git fetch origin main` always writes `FETCH_HEAD`. Whether it also moves the
remote-tracking ref depends on the configured refspec and git's opportunistic
update, and that did not happen here; the cause was not established. A bare
`git fetch origin` has no such ambiguity: it updates every remote-tracking ref
the refspec names.

## The rule

- Fetch with `git fetch origin`, not `git fetch origin main`, before creating
  a worktree.
- Before `git worktree add … origin/main`, confirm
  `git rev-parse origin/main` matches the sha `git ls-remote origin main`
  prints. If it does not, the fetch did not do what it seemed to.
- A branch with no commits of its own that sits on a stale base is moved with
  `git rebase origin/main`; it fast-forwards and no guard objects.

## Generalisation

A command's output is the evidence of what it did, not the command's name.
"Fetch main" printing one `FETCH_HEAD` line and no `-> origin/main` line is a
fetch that did not update `origin/main`, and the ref it was meant to refresh
should be checked before anything is built on it.

## Again (2026-11-19)

A session ran `git fetch origin main` and created its worktree before it had
read this directory. The ref happened to be current
(`git ls-remote origin main` matched), so nothing was lost, but only luck
made it so. This category is loaded before the first git command of a
session, the fetch included, not when the commit comes up.

## A third time (2026-11-21)

It happened again, the same way: `git fetch origin main`, then the worktree,
then this directory. The ref was current once more, by luck once more. The
note above asked for this category to be read before the first git command,
and a note inside a lesson is read only by a session that has already
opened the lesson, which is the step that was skipped. The command now
stands in the "How to work" rule of the root `AGENTS.md`, which every
session has read before it runs anything.

A rule that guards a session's first step belongs in the file the session
starts with. Written anywhere that is loaded on demand, it is read after
the step it was meant to guard.

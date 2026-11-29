<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A rebased branch needs the owner to push — the guard blocks every force

**Date:** 2026-11-08
**Category:** git-workflow

## What happened

`main` moved while PR #17 was open and GitHub marked the pull request
conflicting. `git merge` is blocked by the factory-guard hook, so the
session rebased the branch onto `origin/main`, resolved four additive
conflicts, folded a Prettier fix into the commit that caused it, and ran
the full gate. The push then failed before git ran: the same hook refuses
`git push --force`, and it matches `--force-with-lease` too. The remote
still held the pre-rebase history, so a plain push would have been
rejected as non-fast-forward. The owner ran the lease push themselves and
the update landed.

## Why

The guard exists so an agent never rewrites a published branch. A rebase
of a pushed branch is exactly that, however carefully it was gated. There
is no agent-side path between "no merge commits" and "no force pushes" once
the branch has been pushed; the integration step belongs to a human.

## The rule

- Before rebasing a branch that has already been pushed, say so: the
  result can only land by the owner running
  `git push --force-with-lease origin <branch>` from the worktree.
- Prefer rebasing before the first push. Once a PR is open and `main`
  moves, resolve the conflicts locally, gate them, and hand the push over
  with the exact command, rather than looking for a way around the hook.
- Never substitute `git push origin +<branch>`, a branch delete and
  re-push, or any other spelling of a force; they are the thing the guard
  forbids.

## Generalisation

When two guards close every path an agent has, the task is to prepare the
work and name the one human action that completes it, not to find the
spelling the guard missed.

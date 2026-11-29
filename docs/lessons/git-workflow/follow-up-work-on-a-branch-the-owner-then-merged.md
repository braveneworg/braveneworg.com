<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Follow-up work went onto a branch the owner then merged

**Date:** 2026-11-15
**Category:** git-workflow

## What happened

PR #48 was open, green and handed to the owner. The owner answered a
question from that hand-over with a request for more work, and the session
kept going in the same worktree, on the same branch: three more commits,
gated, built and e2e-tested. The push was refused:

```
! [remote rejected] feat/content-above-fold -> feat/content-above-fold
  (cannot lock ref 'refs/heads/feat/content-above-fold': unable to resolve
  reference 'refs/heads/feat/content-above-fold')
```

The owner had merged the pull request ten minutes earlier and GitHub had
deleted its branch. The three commits were carried to a new worktree off the
new `main` with `git cherry-pick`, and went up as a pull request of their
own.

## Why

A pull request that is green and handed over is the owner's to merge at any
moment; that is what handing it over means. From then on its branch is
published history with a short life, not a place to keep working. The
session treated "the same subject" as "the same branch".

## The rule

- Once a pull request has been handed to the owner, new work starts in a
  new worktree off freshly fetched `origin/main`, even when it continues
  the same subject. Add to the open branch only to fix what that pull
  request itself got wrong (a failing check, a review comment).
- Before the first commit of any follow-up, run
  `gh pr view <n> --json state`. `MERGED` means the branch is gone.
- When it has happened: fetch, confirm `git diff <old head> origin/main` is
  empty (the merge added nothing else), create the new worktree, and
  `git cherry-pick` the unpushed commits. `git diff <old tip> HEAD` empty
  then proves the tree is the one that was tested.

## Generalisation

Handing work over changes who decides its lifetime. State that someone else
may close at any moment is not a base to build on without looking at it
again first.

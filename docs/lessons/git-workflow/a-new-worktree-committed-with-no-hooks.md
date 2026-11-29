<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A new worktree committed with no hooks

**Date:** 2026-11-26
**Category:** git-workflow

## What happened

A worktree was made off `origin/main` with `git worktree add`, and its
first command that touched dependencies was `pnpm add winston`. Its first
commit went through with no output at all: no "Pre-commit checks
complete!", no "commitlint passed". A commit in another worktree that same
hour had printed both.

## Why

`core.hooksPath` is `.husky/_`, a relative path set once in the shared
`.git/config`, so every worktree reads it against its own root. That folder
is not tracked: husky writes it when `pnpm install` runs the `prepare`
script. `pnpm add` did not run `prepare`, so the folder was never made, and
git skips hooks without a word when the hooks path is missing. The commit
was not pushed, and the pre-push gate would have run, but nothing ran on the
commit: no gitleaks, no lint-staged, no commitlint.

## The rule

- After creating a worktree, check `ls .husky/_` before the first commit.
  If it is missing, run `pnpm exec husky` (or `pnpm install`) to write it.
- Read a commit's hook output. A commit that prints nothing between
  `git commit` and the `[branch sha]` line ran no hooks.
- A commit made without hooks and not yet pushed is put right with
  `git reset --soft HEAD~1` and the same `git commit` once the hooks exist,
  so they run on the same staged set.

## Generalisation

A gate that can be absent without an error has to be checked for, not
assumed. Silence from it means "passed" or "never ran", and only its output
tells the two apart.

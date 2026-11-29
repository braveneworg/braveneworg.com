<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Stale `.next/types` survive a deleted route and fail the typecheck

**Date:** 2026-11-08
**Category:** tooling

## What happened

PR #21 moved the About page under `[slug]` and deleted
`src/app/(frontend)/about/page.tsx`. Merging that `main` into two other
worktrees made `pnpm run typecheck` fail in the pre-commit and pre-push
hooks:

```
.next/types/app/(frontend)/about/page.ts(2,24): error TS2307: Cannot find
module '../../../../../src/app/(frontend)/about/page.js'
```

Nothing in the branch was wrong: CI, which starts from a clean checkout,
passed the same tree. The worktree's `.next/types/` still held the route
type `next typegen` had generated for the About page on an earlier run, and
`typegen` adds and rewrites files but never removes the ones whose route is
gone. `tsconfig.json` includes `.next/types/**/*.ts`, so the orphan was
compiled and its import of the deleted page failed.

## Why

`.next/types/` is a generated mirror of `src/app/`, kept in a gitignored
cache. The mirror only ever grows: a route deleted in `src/app/` leaves its
type file behind, and that file imports a module that no longer exists.
Every worktree that had run `dev`, `build` or `typegen` before pulling the
deletion carries the orphan.

## The rule

- When a typecheck fails only inside `.next/types/`, and only in a worktree
  that has pulled a route deletion or rename, the failure is the cache, not
  the code. Delete that route's file under `.next/types/app/` (or the whole
  `.next/types/` directory) and run `pnpm run typecheck` again.
- Check it before resolving anything else: a merge that deletes an App
  Router file will do this in every worktree that has ever built it.
- A worktree that has run `next dev` has a second copy of the mirror,
  `.next/dev/types/validator.ts`, which fails the same way
  (`Cannot find module '../../../src/app/(frontend)/about/page.js'`).
  Delete that file too; `tsconfig.json` includes `.next/dev/types/**/*.ts`.

## Generalisation

A generated directory that is only ever added to is a cache with no
invalidation. When a check reads it as source, a deletion upstream turns
into a compile error that the fresh checkout in CI never sees.

<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A worktree named `…-src` widened the coverage report

**Date:** 2026-12-04
**Category:** testing

## What happened

A one-line change to the Content-Security-Policy was made in the worktree
`.claude/worktrees/fix-csp-object-src`. The unit suite passed, 4,049 tests
of 4,049, and the push was refused all the same:

```
| Branches   | 100.00%  |  96.64%  | ⬇️ -3.36% | ❌ FAIL |
```

The change added no branch. The report listed `next.config.ts`,
`e2e/sitemap.ts`, `scripts/coverage-gate.ts` and the backup scripts, none
of which is under `src/`.

## Why

`coverage.include` is `src/**/*.{ts,tsx}`. Vitest does not match it from
the project's root: `isIncluded` hands picomatch each file's **absolute
path** with `contains: true`, so the glob may begin anywhere in the path.
In `…/worktrees/fix-csp-object-src/next.config.ts` it begins at the last
three letters of the directory's name, and `src/next.config.ts` matches.
Every file a test loaded was counted, with the branches the baseline never
had to cover.

## The rule

- A worktree's directory never ends in `src`. Name it for the change
  without the directive's last word, or add a word after it
  (`fix-csp-object-src-none`). The branch may keep any name: it is not in
  the path.
- A coverage report that lists a file outside `src/` is measuring the
  wrong set. Read the file column before the percentages, and do not add
  a test or move the baseline to answer it.
- When it has happened, move the worktree (`git worktree move`), install
  again and push from the new path. Nothing in the commit changes.

## Generalisation

This is
[`a-playwright-file-filter-matched-the-worktree-path.md`](a-playwright-file-filter-matched-the-worktree-path.md)
again, in a glob. A pattern written as if from the project's root is
matched against whatever path the tool holds, and the checkout's own name
is part of that path. A change named after a directory the project already
has (`src`, `e2e`, `scripts`) is the name most likely to match.

## Since the glob starts at the root (2026-12-04)

`coverage.include` is now `coverageInclude(root)` (`vitest.config.ts`): the
same glob with the checkout's root written in front, its glob characters
escaped. A directory ending in `src`, or a clone under `~/src/`, no longer
widens the report, and `scripts/coverage-gate-fixture.spec.ts` runs a real
child Vitest in both a `…-src` directory and one named with parentheses
and brackets. The first and third rules above have nothing left to catch.
The second stands: read the file column before the percentages.

- A glob handed to Vitest's coverage is written from the root it is given,
  never bare. `coverage.exclude` is matched the same way, anywhere in the
  path, so an entry there is checked against a path that holds its words
  before it is trusted.
- A spec that runs a child in the temp directory names it by its real path
  (`realpathSync`): on macOS `/var` is a link to `/private/var`, and a glob
  anchored at the link matches no file the child reports.

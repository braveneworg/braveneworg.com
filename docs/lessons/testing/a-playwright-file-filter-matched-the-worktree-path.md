<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A Playwright file filter matched the worktree's own path

**Date:** 2026-11-15
**Category:** testing

## What happened

A new spec, `e2e/fold.spec.ts`, was to be run on its own against a dev
server on a throwaway database:

```
pnpm exec playwright test -c e2e/playwright.config.ts fold
```

Nineteen tests ran, not one. The audit form specs submitted requests and
redeemed a promo code, and the login challenge spec failed for want of the
admin variables. The worktree was
`.claude/worktrees/feat-content-above-fold`.

## Why

Playwright's positional argument is a regular expression matched against
each test file's **absolute path**, not its name. `fold` is in the
worktree's directory name, so every spec under it matched. The filter that
was meant to narrow the run selected all of it, and the specs that write
(audit requests, a promo code redemption) wrote to whatever database the
server was pointed at. Here that was a throwaway Mongo. With the checkout's
own environment it would have been the live one.

## The rule

- Run one e2e test by its title: `-g "<words from the test's name>"`. A
  title does not contain the checkout's path.
- If a file filter is needed, anchor it past the directory:
  `e2e/fold\.spec\.ts$`.
- Before any e2e run that is meant to be partial, read the first line of
  the output. `Running 19 tests` when one was meant is the signal to stop
  the run, not to read its failures.
- Never point an e2e run at a server whose database is not a throwaway:
  the suite submits forms.

## Generalisation

A filter is matched against what the tool sees, which is rarely just the
part you typed it for. A branch or worktree named after the feature shares
its words with the feature's files, so the name of the work is the likeliest
string to over-match.

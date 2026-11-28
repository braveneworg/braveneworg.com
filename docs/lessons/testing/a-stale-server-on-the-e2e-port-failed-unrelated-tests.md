<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A stale server on the e2e port failed tests the change never touched

**Date:** 2026-11-11
**Category:** testing

## What happened

After a review-fix commit, the e2e suite was rerun the way it had passed an
hour earlier: a fresh throwaway Mongo, `scripts/seed.ts`, `pnpm run build`,
`pnpm e2e`. Six tests failed, among them the login challenge and the phone
nav, which the change had not touched, and axe reported `/audit:
html-has-lang`: the audit page was rendering Next's error page.

Between the two runs a `next start -p 3100` had been launched by hand for
screenshots. A `pkill -f "next start -p 3100"` had reported nothing and
killed nothing (the listening process's command line did not match), so the
old server was still up. `e2e/playwright.config.ts` sets
`reuseExistingServer: !process.env.CI`, and the local env wrapper exported
`CI=` (empty, which is falsy), so Playwright reused the stale server, whose
`.next` directory the new build had replaced underneath it.

## Why

A server started for a visual check is state that outlives the check. The
e2e runner's reuse rule is a convenience for a developer who started the
server on purpose; it cannot tell that server from one left behind, and a
`next start` keeps serving from chunk names that a rebuild has deleted.

## The rule

- Before `pnpm e2e` locally, confirm nothing listens on the port:
  `lsof -nP -iTCP:3100 -sTCP:LISTEN` must print nothing. Kill by PID from
  that list, not by `pkill -f` on a command-line guess, and check the list
  again.
- Never rebuild while a `next start` of the previous build is running; stop
  it first.
- When the e2e suite fails on tests the change could not have reached, the
  environment is the suspect: check the port before reading the traces.

## Generalisation

A gate that reuses whatever it finds running will judge the wrong build. Make
the state it finds the state you meant, and verify the absence with the tool
that lists listeners, not with the exit status of a kill.

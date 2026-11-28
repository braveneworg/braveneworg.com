<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Two admin logins at once drop a session

**Date:** 2026-11-21
**Category:** testing

## What happened

A local `pnpm e2e` run, on the Dependabot upgrade of Payload 3.93.0 to
3.94.1, failed on a flaky test, a different one in `e2e/audit-form.spec.ts`
each run. The form step passed; the admin query after it read
`docs: undefined`. The trace showed why: `POST /api/users/login` answered
200 and the very next `GET /api/audit-requests` with that token answered 403.

Each call to `adminToken` (`e2e/admin.ts`) logs in as the same admin user.
Payload stores a session on the user document at every login and checks the
token's session on every request. Two logins at the same moment each read the
user, add their own session and write the list back, and the second write
loses the first session. A probe that fired two logins together and then
queried with both tokens got one 200 and one 403 in 20 rounds out of 20,
on Payload 3.94.1 and on 3.93.0 alike: the upgrade did not cause it.

CI never shows it: its runner has two cores, so Playwright runs one worker
and no two logins overlap. A laptop runs several.

A first attempt to measure the flake used `--repeat-each=8` on the promo
code test. That measures nothing: every repeat redeems the same seeded
code, so the repeats fail on each other.

## The fix

The admin logs in once per run. `e2e/global-setup.ts` calls `logInAdmin`
before any worker starts and leaves the token in `E2E_ADMIN_TOKEN`; the
workers inherit it, and `adminToken()` only reads it. Once per worker was
considered and rejected: two workers starting together still log in side by
side, and both flakes above were between workers.

## The rule

- Never log the e2e admin in from a test. Take the run's token from
  `adminToken()`; a spec that needs a login of its own (the login challenge)
  logs in as nobody or checks the refusal, and never as the admin.
  `scripts/e2e-config.spec.ts` pins the global setup.
- Judge whether a change caused a flake by running the same probe against
  `origin/main`, not by the diff alone. Look for a 200 followed by a 403 in
  the trace's network log.
- `--repeat-each` only measures a test that can run beside itself. One that
  redeems a fixed code, or names its records by `Date.now()`, collides with
  its own repeats; rerun the whole suite on a fresh database instead.

## Generalisation

A shared account is shared state. Tests that log in as one user in parallel
race on whatever the server writes at login, and a runner with one worker
hides it.

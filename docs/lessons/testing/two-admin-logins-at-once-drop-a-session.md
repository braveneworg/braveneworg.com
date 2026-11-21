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
code test. That measures nothing: every repeat redeems the same seeded code
(`***REMOVED***`), so the repeats fail on each other.

## The rule

- A flaky e2e test that reads the admin API after `adminToken` on a local,
  multi-worker run is this race until a trace says otherwise. Look for a 200
  login followed by a 403 in the trace's network log before suspecting the
  change under test.
- Judge whether a change caused a flake by running the same probe against
  `origin/main`, not by the diff alone.
- `--repeat-each` only measures a test that can run beside itself. One that
  redeems a fixed code, or names its records by `Date.now()`, collides with
  its own repeats; rerun the whole suite on a fresh database instead.
- The fix belongs in `adminToken`, not in a retry: log in once per worker and
  reuse the token, or give each worker its own admin user.

## Generalisation

A shared account is shared state. Tests that log in as one user in parallel
race on whatever the server writes at login, and a runner with one worker
hides it.

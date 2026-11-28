<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A flaky e2e test passed the gate and the merge deployed

**Date:** 2026-11-08
**Category:** testing

## What happened

The `main` run for PR #19 printed this in the e2e step and still went green,
so the deploy job ran:

```
×±
  1) [chromium] › e2e/a11y.spec.ts:14:1 › axe finds no WCAG 2.2 AA violations on any sitemap route
    Test timeout of 30000ms exceeded.
  1 flaky
  12 passed (1.4m)
```

`e2e/playwright.config.ts` set `retries: 1` in CI. Playwright calls a test
that fails and then passes on retry "flaky", and by default a flaky test
does not fail the run: the process exited 0, the job passed, and `needs:
verify` on the deploy job was satisfied.

The timeout itself came from the shape of the axe test: one test walks every
route in the live sitemap under the default 30 s budget, so the budget per
route shrinks as the site gains pages, and a slow runner ran out.

## Why

A retry is a diagnostic: a second attempt with its own trace shows whether
a failure repeats. Playwright's default turns it into a verdict instead, and
a gate that a retry can switch off is not a gate. Nothing in the job's
output marked the difference; the reporter's `±` and the word `flaky` were
the only signs.

## The rule

- `failOnFlakyTests: true` in the Playwright config, pinned by
  `scripts/e2e-config.spec.ts`. The retry stays for its trace; the run fails
  all the same.
- A test that loops over a list fetched at run time sets its own budget from
  the list's length (`test.setTimeout(paths.length * ROUTE_BUDGET_MS)`), so
  each route gets what a test of its own would.
- When a CI log shows `flaky` or `±` next to a green check, the run did not
  pass; read the first attempt's failure.

## Generalisation

Every test runner has a default for what counts as passing, and the default
is set for a developer's loop, not for a deploy gate. Before a runner's exit
code decides a deploy, read what its exit code means.

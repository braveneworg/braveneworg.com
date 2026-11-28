<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# An e2e spec passed alone and was rate-limited in the suite

**Date:** 2026-11-18
**Category:** testing

## What happened

`e2e/audits-full.spec.ts` was written and run on its own, in its own
Playwright project:

```
pnpm e2e --project audits-full --no-deps
  6 passed (12.3s)
```

It was committed on that. The whole suite, run next against the same build,
failed in it:

```
✘ [audits-full] › the audit page takes a waitlist entry in place of the form, one per address
  Locator: getByRole('status')
  Error: element(s) not found
```

The page under test showed why, in the error context:

```
- form "Join the waitlist":
  - alert: Too many requests from your connection. Please try again in a few minutes.
```

## Why

Every lead form and the pay step go through one `RateLimiter`: five
submissions per address in ten minutes, counted in the server's memory. The
e2e run is one browser on one machine against one `next start`, so every
spec is the same visitor. `audit-form.spec.ts` had sent three before the new
spec started; the new spec's third was the suite's sixth.

Run alone, the spec met a server Playwright had just started, with an empty
count. `--no-deps` skips exactly the specs that spend the limit. The run
that passed was not the run CI makes.

## The rule

- A spec that submits a form sets an address of its own on each test:
  `page.setExtraHTTPHeaders({ 'x-forwarded-for': … })` in a `beforeEach`,
  from the documentation range 203.0.113.0/24. `next start` has no proxy in
  front of it, so the limiter keys on the header as given. A fresh address
  per test also keeps a CI retry from being refused for what the first
  attempt sent.
- A new e2e spec is not green until `pnpm e2e` has passed whole, in the
  order CI runs it. A run of one project, or one file, proves the spec's
  logic and nothing about what it shares with the others.
- When an e2e test fails on a form's answer, read the page snapshot in
  `test-results/…/error-context.md` before the trace: the form's own alert
  says what the server answered.

## Generalisation

Anything a server counts in memory is shared by every test that reaches the
same process: a rate limit, a cache, a lockout. A test that passes against a
fresh process has shown that it works first, not that it works fifth.

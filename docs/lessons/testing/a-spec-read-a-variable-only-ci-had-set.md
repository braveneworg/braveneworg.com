<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A spec read a variable that only CI had set

**Date:** 2026-11-16
**Category:** testing

## What happened

Google Analytics is switched on by `NEXT_PUBLIC_GA_MEASUREMENT_ID`. So that
e2e could test the consent banner, the same change added a placeholder ID to
the `env:` block of the CI job. The whole gate passed locally, coverage and
the pre-push hook included, and the pull request's first CI run failed in 79
seconds:

```
FAIL src/app/(frontend)/layout.spec.tsx > FrontendLayout >
  neither asks for consent nor offers Cookie settings while Google Analytics is off
AssertionError: expected [ <section …>, … ] to deeply equal [ null, null ]
```

CI stops at the first failure. Run locally with the variable set, eight
tests in three specs failed: every one that meant "Google Analytics is off"
by not mentioning the variable at all.

## Why

A job-level `env:` reaches every step, the unit tests as well as the build
it was written for. The specs stubbed the variable when they wanted it on
and relied on the shell when they wanted it off, and the shell they were
written in had never set it. "Unset" was an input the tests took from their
surroundings, and CI's surroundings were different by the same commit's own
doing.

## The rule

- A spec states every environment variable its subject reads, off as well
  as on: `vi.stubEnv('NAME', '')` in `beforeEach`, with `vi.unstubAllEnvs()`
  after. A value the test does not set is a value it does not control.
- After adding a name to the CI job's `env:`, run the unit suite once with
  that name set the same way before pushing:
  `NEXT_PUBLIC_GA_MEASUREMENT_ID=G-E2E0000000 pnpm run test:run`.
- When a new switch is read by a module other specs render (a layout, the
  proxy), search for those specs and give each the stub; the failure will
  not be in the new spec.

## Since the jobs were split (2026-11-19)

The unit tests now run in the `gates` job, which has no `env:` at all; the
site's placeholders are on the `e2e` job, with the build they were written
for (`scripts/ci-workflow.spec.ts` pins it). A name added there no longer
reaches a unit test, so the second rule above has nothing left to catch. The
first and third stand: a spec still states every variable its subject reads,
because a developer's shell, or a later change to the workflow, can set one
just as that job did.

## Generalisation

A default is an input. A test that passes because nothing set a variable is
testing the machine it ran on, and the first machine that sets it will say
so.

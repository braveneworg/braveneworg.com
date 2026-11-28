<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A second e2e worker bought nothing on the CI runner

**Date:** 2026-11-19
**Category:** testing

## What happened

The e2e step was the longest of the CI job, and its log said
`Running 45 tests using 1 worker`. Playwright's default is half the cores
and GitHub's runner has two, so the config was given `workers: '100%'` in
CI. On a 14-core Mac, with the worker count forced to two, the suite went
from 63 s to 35 s. The change was committed, pinned by a spec and written up
in the pull request as the largest single saving.

The pull request's first CI run then took 3.2 minutes for e2e, against 2.4
on `main` the night before. One run proves little there: two runs of the
same commit, 47 seconds apart, took 350 s and 495 s that day, depending on
the runner each landed on. So the suite was run three times in one job, on
one machine and one build (run 44526557026):

| Workers | Wall  | Sum of the tests' own times |
| ------- | ----- | --------------------------- |
| 2       | 3.0 m | 304 s                       |
| 1       | 3.0 m | 177 s                       |
| 2       | 2.8 m | 293 s                       |

Every test ran about 1.7 times slower with a second worker beside it, and
the run was no shorter. The setting was taken out again.

## Why

A worker is only worth having when there is an idle core for it. On the Mac
there were twelve. On the runner, one test already keeps both cores busy:
the Playwright process, the browser's several processes and the `next start`
server it loads pages from. A second worker divides the same two cores.

The local measurement answered "is the suite faster with two workers?" for
a machine where the answer was never in doubt. The question that mattered
was about the runner, and nothing measured it until the change was already
pushed. A slower test is also a test nearer its timeout, and a test that
passes only on its retry fails the run (`failOnFlakyTests`), so the setting
cost safety and returned nothing.

## The rule

- A change made to speed CI up is measured on a CI runner before it is
  called a gain. A laptop's result says the change is correct, not that it
  is faster there.
- Compare on one machine in one job: the same step twice, with and without
  the change. Never compare a run with another run, since runners differ by
  half again from one to the next.
- Before adding workers, ask what the suite is bound by. `nproc` on the
  runner is 2; a suite that keeps two cores busy with one worker has no
  parallelism left to take.
- The e2e config sets no `workers`; `scripts/e2e-config.spec.ts` pins that
  with the numbers above.

## Generalisation

A speed-up is a claim about a machine. Measured on a different machine, it
is a claim about that one, however reasonable the reason it should carry
over.

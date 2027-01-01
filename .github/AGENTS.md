<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# .github/ — CI and deployment

Read with the root [`AGENTS.md`](../AGENTS.md). Load `docs/lessons/testing/`
and `docs/lessons/tooling/` before changing a workflow.

## Jobs

- CI (`.github/workflows/ci.yml`) is two jobs side by side and a third that
  waits for them: `gates` (type check, lint, format, unit tests with
  coverage), `e2e` (MongoDB, seed, build, end-to-end) and `verify`, the one
  check `main`'s ruleset requires ("All CI jobs passed"). `verify` passes
  only when both results are `success`, and the deploy job needs it.
- A new CI step goes into `gates` or `e2e`; a new job is no gate until
  `verify` needs it and tests its result, since nothing else blocks a merge.
  `gates` has no `env:`: the site's placeholder variables belong to `e2e`.
- The build restores webpack's cache from the last build on `main`, keyed on
  the lockfile, `next.config.ts` and the workflow itself; only a push to
  `main` saves it. `scripts/ci-workflow.spec.ts` pins all of it.
  See `docs/lessons/testing/a-workflow-pin-passed-before-the-workflow-changed.md`.
- Keep `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` in the `e2e` job's `env:`. Next
  puts that key into the version of webpack's cache and makes a new one for
  every build that is not given one, so without it the cache is restored and
  never read.
  See `docs/lessons/tooling/a-restored-webpack-cache-was-never-read.md`.

## Speed and flakes

- Both the build and e2e are bound by the runner's two cores, so a change
  meant to make CI faster is measured there, the same step twice in one job,
  before it is called a gain. The e2e config sets no `workers` for that
  reason: a second one was measured and bought nothing.
  See `docs/lessons/testing/a-second-e2e-worker-bought-nothing-on-the-ci-runner.md`.
- CI retries a failed e2e test once for a second trace, and a test that
  passes only on the retry still fails the run (`failOnFlakyTests`, pinned by
  `scripts/e2e-config.spec.ts`).
  See `docs/lessons/testing/a-flaky-e2e-test-passed-the-gate.md`.

## Deployment

- Vercel's Git integration is off (`vercel.json`): the `deploy` job in
  `ci.yml` deploys production only after the gates pass on `main`, and a pull
  request gets no preview deployment. Never make a Vercel check a required
  status. Both are pinned by `vercel.json.spec.ts` and
  `scripts/ci-workflow.spec.ts`.
- The job runs `.github/scripts/deploy-production.sh`, which starts the
  deployment and asks Vercel for its state every ten seconds. Never let
  `vercel deploy` do the waiting: it does not notice a blocked deployment, and
  the job hung until its timeout without a reason (2026-11-30, 2026-12-31).
  `scripts/deploy-production.spec.ts` runs the script against a stand-in CLI.

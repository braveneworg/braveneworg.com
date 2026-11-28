<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# `upload-artifact` v4 skipped `.lighthouseci/` and reported success

**Date:** 2026-11-07
**Category:** tooling

## What happened

CI run 42385118231 failed its Lighthouse budget, and the reports that would say
why were meant to be in the `reports` artifact. There was no artifact. The
"Keep reports" step had passed:

```
No files were found with the provided path: playwright-report/
e2e/test-results/
.lighthouseci/. No artifacts will be uploaded.
```

Lighthouse CI had written twelve reports to `.lighthouseci/` a second earlier
("Dumping 12 reports to disk").

## Why

`actions/upload-artifact` v4.4.0 and later default `include-hidden-files` to
`false`, and a hidden directory counts as a hidden file: everything under
`.lighthouseci/` was dropped before the search began. The step logs its inputs,
and `include-hidden-files: false` was there in plain sight. With
`if-no-files-found: ignore`, an empty search is a warning, not a failure, so the
step stayed green.

The other two paths were empty for ordinary reasons. In CI the Playwright
reporter is `github`, which writes no `playwright-report/`, and
`e2e/test-results/` holds traces only for a failed test.

## The rule

- **Set `include-hidden-files: true` on any upload whose paths name a dot
  directory**, and keep the paths explicit. The option applies to everything the
  paths match, so a broad path such as `.` would sweep in `.env` and `.git`.
- `scripts/ci-workflow.spec.ts` pins the step's paths, and requires the option
  exactly when one of them is hidden. Lighthouse has since been removed from CI,
  so the step uploads only the two Playwright directories and does not set it.
- **Read a green upload step's log before trusting the artifact.**
  `if-no-files-found: ignore` turns "uploaded nothing" into a pass.

## Generalisation

A step that tolerates an empty result cannot tell you it found nothing; only its
log can. When a step exists to keep evidence, check that the evidence arrived
the first time it should have, not the first time you need it.

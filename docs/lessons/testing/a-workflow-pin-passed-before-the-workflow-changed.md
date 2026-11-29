<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A workflow pin passed before the workflow changed

**Date:** 2026-11-19
**Category:** testing

## What happened

CI was split into two jobs with a third, `verify`, that waits for both. The
new tests in `scripts/ci-workflow.spec.ts` were written first and run against
the old one-job workflow, where all of them should have failed. Two passed:

```ts
// "runs whatever became of the jobs it waits for"
expect(jobLines('verify')).toContain('if: always()');

// "gives the unit tests none of the environment of the site under test"
expect(jobLines('gates').filter((line) => line.startsWith('env:'))).toEqual([]);
```

The old `verify` job had no `if:` of its own. The line the first test found
belonged to its last step, "Keep reports". The second test asked about a job
that did not exist yet, and an empty list of lines has no `env:` in it.

## Why

`jobLines` returns every line of a job with its indentation trimmed away, so
a setting of the job and a setting of one of its steps are the same string.
The first test asked "is this text somewhere in the job?" when the rule was
about the job itself. Had it gone in as written, a later edit that dropped
the job's `if: always()` while any step kept one would have left `verify`
skipped on a failed gate, which GitHub counts as a passed required check,
with the pin still green.

The second is the plainer fault: a "contains none of" assertion over
something that is missing passes for the wrong reason.

Both were seen only because the tests were run before the change. Written
after it, they would have passed the first time and looked correct.

## The rule

- A pin on a job's own setting (`needs`, `if`, `env`, `runs-on`) reads
  `jobSettings(id)`, the lines one level inside the job. `jobLines(id)` is
  for "this step or command is in the job".
- A test that something is absent also asserts that the thing it looked in
  is there (`found: true` beside the empty list).
- Run a new pin against the code before the change and read which tests
  pass. One that is green too early is matching something else.

## Generalisation

A test over text matches wherever the text is. When the structure the text
sits in carries the meaning, the query has to carry the structure too, and
the cheapest check that it does is to watch it fail first.

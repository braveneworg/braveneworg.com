<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A spec that repeated a repo-wide scan tripped the scan

**Date:** 2026-11-16
**Category:** testing

## What happened

The privacy policy and the terms were added to the seed
(`src/seed/legal.ts`) with a spec beside them. One of its tests checked that
neither document names the business without ", LLC":

```ts
expect(text).not.toMatch(/Brave New Org(?!, LLC)/);
```

The new spec passed on its own. The full run then failed somewhere else:

```
FAIL scripts/legal-name.spec.ts > follows every mention of the business outside the header brand
AssertionError: expected [ 'src/seed/legal.spec.ts:56' ] to deeply equal []
```

## Why

`scripts/legal-name.spec.ts` already reads every file under `src/` and fails
on the bare name, so it covered `legal.ts` from the moment the file existed.
The new test was a second copy of that rule, and the pattern it needed to
state the rule is itself the bare name in a file under `src/`. The scan
cannot tell a mention from a pattern that looks for one.

Running only the new spec hid it: the failure belonged to a spec the change
never touched.

## The rule

- Before writing a test for a repo-wide rule (the legal name, the toolchain
  pins, the price tokens), look in `scripts/*.spec.ts` for the scan that
  already holds it. A new file under the scanned directory is covered
  without a line of new test.
- Run the full `pnpm run test:run` before calling a new spec green. A scan
  fails in its own file, not in the one that broke it.

## Generalisation

A rule enforced by reading the source applies to the tests too. Restating it
locally adds a second place to keep in step and, when the rule is about what
text may appear, puts the forbidden text in the file that forbids it.

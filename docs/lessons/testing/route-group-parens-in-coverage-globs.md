<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Route-group parentheses silently broke a coverage exclude

**Date:** 2026-11-05
**Category:** testing

## What happened

Moving the app into the `(frontend)` and `(payload)` route groups meant
excluding Payload's generated files from coverage:

```ts
exclude: ['src/app/(payload)/**', 'src/app/(frontend)/layout.tsx'];
```

`vitest.config.spec.ts` passed — its "no inert entry" and "measured source set"
checks both saw those files excluded. The coverage run itself then reported
every generated `(payload)` route at 0% and failed the 95% threshold.

## Why

The two halves use different glob engines. The spec resolves the measured set
with Node's `fs.globSync`, which reads `(payload)` literally. Vitest's coverage
matches `exclude` with picomatch, which reads a bare `( … )` as a regex group:
`src/app/(payload)/**` matches `src/app/payload/…` and nothing that exists.
Backslash escapes do not help either — picomatch honours `\(`, but
`fs.globSync` then matches nothing.

## The rule

Write a route-group directory in any coverage glob as character classes:
`src/app/[(]payload[)]/**`. Both engines read `[(]` as "a literal `(`", so the
spec and Vitest agree.

After editing `coverage.exclude`, run `pnpm run test:coverage` and read the
file table — the config spec passing is not evidence that Vitest excluded the
same files.

## Generalisation

When two tools consume the same pattern string, a test that exercises one of
them proves nothing about the other. Check the consumer that actually decides
the outcome.

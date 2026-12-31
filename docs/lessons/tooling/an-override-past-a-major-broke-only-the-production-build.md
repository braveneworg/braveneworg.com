<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# An override past a major broke only the production build

**Date:** 2026-12-31
**Category:** tooling

## What happened

An advisory sweep lifted `glob` from 14 to `^15.0.14` with an override,
because `@sentry/bundler-plugins` asks for ^14.0.3 and the fix is in 15. The
audit was clean, and the type check, the unit tests, the build and the whole
e2e suite passed. The code review then ran Sentry's plugin with a token, and
the build died:

```
TypeError: e.isDirectory is not a function
```

The plugin hands glob's `Ignore` a partial path object. glob 15.0.16 started
to call a method that object does not have.

## Why the gates passed

`sentryBuildOptions` turns source maps off without `SENTRY_AUTH_TOKEN`, and
only Vercel's production build has one. CI and a local build never reach the
filter. The merge would have failed at the deploy.

An import check had passed too: the filter loaded, and only calling it threw.

## The rule

- An override that crosses a parent's major is a change to that parent. Find
  each call the parent makes into the package, and run it.
- Pin such an override to an exact version that was tested, not to a range.
- When the parent does its work only in production, build once the way
  production does: a placeholder `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and
  `SENTRY_PROJECT`, and `SENTRY_URL` at a closed local port. The upload fails
  with a warning, and the build must still finish.
- `scripts/sentry-upload-filter.spec.ts` calls the filter, so a later bump of
  glob fails there first.

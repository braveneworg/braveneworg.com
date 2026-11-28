<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Module state was not shared across Next's server bundles

**Date:** 2026-11-27
**Category:** react-nextjs

## What happened

`src/lib/logger.ts` kept the error reporter in a module-level `let`, set by
`reportErrorsTo`. Sentry's start-up in `src/instrumentation.ts` called it,
every unit test passed, and on a production build no `logger.error` from a
route ever reached Sentry. The webhook route logged its error; the fake
ingest server received nothing.

## Why

`next build` (webpack) compiles `instrumentation.js` as an entry of its
own, and inlines or chunks the same source module into each route as well:
the build held six copies of the logger. Each copy has its own module
scope, so the reporter set in the instrumentation's copy was `undefined` in
the route's. Vitest loads a module once, so no unit test could see it.

## The rule

- State that one server entry sets and another reads (a reporter, a
  registry, a hook) lives on `globalThis`, never in a module-level
  variable: a name declared with `declare global { var … }` and read with
  a dot. A `Symbol.for` key read with brackets trips
  `security/detect-object-injection`.
- A spec for such state imports the module a second time after
  `vi.resetModules()` and checks that the two copies share it.
- Prove a wiring between `instrumentation.ts` and route code on a built
  site, not only in unit tests.

## Generalisation

A bundler may give one source file several module instances. A singleton
that "works in tests" is only proven where the bundle is.

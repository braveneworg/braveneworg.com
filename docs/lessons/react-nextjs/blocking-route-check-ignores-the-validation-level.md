<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# The blocking-route check ignores `validationLevel`

**Date:** 2026-11-07
**Category:** react-nextjs

## What happened

Opening the Payload admin in `next dev` raised an issue in the dev overlay:

```
Blocking Route
Next.js encountered uncached data during prerendering.
This prevents the route from being prerendered, blocking navigation and
leading to a slower user experience.
```

`next.config.ts` sets `experimental.instantInsights.validationLevel` to
`'manual-warning'`, and its comment said that limited validation to segments
that export `instant`. The admin exports nothing, so by that reading it
should have been left alone.

## Why

Cache Components runs two separate checks. Instant-navigation validation
honours `validationLevel`: under `manual-warning` only segments with an
explicit `instant` are validated
(`anySegmentNeedsInstantValidation` in
`next/dist/server/app-render/instant-validation/instant-config.js`). The
blocking-route check does not: `isPageAllowedToBlock` walks the route's tree
and allows blocking only when some segment exports `instant = false`. A tree
with no `instant` at all is "not allowed to block", so the first uncached read
during the prerender raises the issue, whatever the validation level.

The frontend layout exports `instant = false` (every page blocks on purpose
for the CSP nonce), so the site never showed it. The Payload route group has
its own root layout, with no `instant`, and every admin page reads cookies and
the database.

## The rule

- Every root layout in the app needs its own `instant = false` when its
  routes render per request. In this app that is `(frontend)/layout.tsx` and
  `(payload)/layout.tsx`; `src/app/payload-admin.spec.ts` pins the Payload
  one, since the file is Payload's scaffold.
- `manual-warning` quiets navigation validation only. Do not expect it to
  silence the blocking-route insight.
- Allowing the route to block is not the whole of it. The dev prerender still
  runs through the admin's render until it reaches a dynamic API, and on the
  way it met Payload's `Date.now()` ("Next.js encountered the unstable value
  Date.now() while prerendering"). The Payload layout therefore does
  `await connection()` before rendering anything. That alone was not enough
  either: React renders the page's server component alongside the layout, so
  the prerender still reached Payload's `RootPage` ("at Page"), and then the
  segment's not-found boundary ("at NotFound", a `new Date()`). The admin
  page and its `not-found.tsx` wait for the request too, and the admin
  renders only at request time.
- The login page does not raise it; the issue appears once an admin page
  reads the database. Check the overlay signed in, not on `/admin/login`.

## Generalisation

A framework's "validation level" may gate one validator and not another with
a similar name. When a setting claims to quiet something and it does not, read
the code path that emits the message rather than the option's description.

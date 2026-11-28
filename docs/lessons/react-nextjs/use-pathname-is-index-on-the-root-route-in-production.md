<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# `usePathname()` is `/index` on the root route in production

**Date:** 2026-11-08
**Category:** react-nextjs

## What happened

PR #25 rested the header's ring glow behind the site name on the home page:
`BrandLink` read `usePathname()`, compared it with `/` through
`isActivePath`, and lit the glow's pseudo-element. The unit tests mocked the
hook with `/` and passed, `next start` lit it, and the comment in the
component said the server HTML lit it without any script.

On the deployed site a first visit to `/`, or a refresh, showed no glow. It
appeared only after navigating away and back. The live HTML had the hover
variant on the glow box and no `aria-current` on the link. The router state
in the same page's flight payload spelled the canonical URL
`["", "index"]`; `/services` spelled it `["", "services"]`.

## Why

Next.js names the root route `/index` internally. Vercel's production server
runs in minimal mode and hands the request over under that name, and the
app renders with `usePathname()` set to `/index`, both in the server HTML
and in the state the client hydrates from. The hook does not say `/` until
the client router navigates. `next start` does not take that path, so the
local build and the e2e run never showed it, and a unit test that mocks the
hook with `/` tests the value the production server never supplies.

## The rule

- Compare the current path through `isActivePath` (`src/lib/active-path.ts`),
  which normalises `/index` to `/`; never compare `usePathname()` with `/`
  directly.
- A behaviour that depends on `usePathname()` being `/` is checked on the
  deployed site, in the server HTML (`curl` the page and read the class
  list or `aria-current`), not only under `next start`.
- When a client component renders right on navigation and wrong on a fresh
  load, read the flight payload's canonical URL parts (`"c":[...]`) in the
  served HTML before touching the component.

## Generalisation

A hook's value in production is set by the production server, and the
production server is not the one the tests run against. When behaviour hangs
on a string the framework supplies, read the string the deployed framework
actually supplied.

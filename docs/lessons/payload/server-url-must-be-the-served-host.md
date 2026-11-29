<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# `serverURL` on a redirected host blocked every admin write

**Date:** 2026-11-08
**Category:** payload

## What happened

In production every save and delete in the admin failed with "You are not
allowed to perform this action", while the list and edit views loaded and
`GET /api/users/me` returned the user. The access functions were plain
`Boolean(user)`, so permissions were not the cause.

`NEXT_PUBLIC_SERVER_URL` was `https://braveneworg.com`. Vercel served the site
at `www.braveneworg.com` and 308-redirected the bare domain to it.

## Why

Payload adds `serverURL` to its CSRF allowlist. For a cookie-authenticated
request that carries an `Origin` header, the cookie counts only when that
origin is on the list (`payload/dist/auth/extractJWT.js`). Browsers send
`Origin` on every write but not on a same-origin `GET`, so reads worked and
writes arrived as anonymous: 403 from the REST API, `UnauthorizedError` from
the form-state server function.

## The rule

- `NEXT_PUBLIC_SERVER_URL` is the host Vercel serves, never one it redirects.
  Changing the redirect direction in Vercel means changing the variable.
- Reproduce without destroying anything: from the admin's console,
  `fetch('/api/<collection>/000000000000000000000000', { method: 'DELETE' })`
  answers 404 when the cookie is honoured and 403 when it is not.

## Generalisation

"Not allowed" from an auth framework is as often "not recognised" as "not
permitted". Check what the server saw as the user before reading the access
rules.

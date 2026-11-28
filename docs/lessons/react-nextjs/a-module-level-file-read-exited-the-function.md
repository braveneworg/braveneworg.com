<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A module-level file read exited the production function

**Date:** 2026-11-08
**Category:** react-nextjs

## What happened

The Vercel logs showed, on unrelated requests (`/about`, the login challenge,
the admin), an unhandled rejection followed by
`Node.js process exited with exit status: 128`, and the browser saw 503s:

```
Error: ENOENT: no such file or directory, open '/var/task/assets/fonts/manrope-latin-800-normal.woff'
```

`src/lib/seo/og-image.tsx` started the read at module level:

```ts
const manrope = readFile(join(process.cwd(), 'assets/fonts/manrope-latin-800-normal.woff'));
```

## Why

Two faults stacked. The file tracer cannot follow a path built at runtime, so
`assets/fonts/` was never copied into the function bundle. And a promise
created at import time has no caller to reject to: when the read failed the
rejection was unhandled, Node exited, and every request in flight on that
instance died with it, not only the Open Graph image.

## The rule

- Files read by a runtime path go in `outputFileTracingIncludes` in
  `next.config.ts`; `next.config.spec.ts` pins the fonts entry.
- Never start I/O at module level. Start it inside the function that needs
  it and cache the promise there, so a failure is that request's error and a
  later request can try again.

## Generalisation

A rejected promise nobody awaits is a crash, and on serverless a crash is
shared by every request on the instance.

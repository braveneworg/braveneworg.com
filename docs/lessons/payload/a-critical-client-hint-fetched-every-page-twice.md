<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A critical client hint fetched every page twice

**Date:** 2026-11-21
**Category:** payload

## What happened

The home page's largest contentful paint was over the site's budget, and
Lighthouse on the live site listed two findings that looked unrelated to
anything in the code: "Avoid multiple page redirects, est. savings of 800 ms"
and "Document request latency: had redirects (1 redirect, +490 ms)". The
site redirects nothing on `/`.

A fresh Chrome profile showed it. The document was requested twice, under one
request id, on every first visit to every page:

```
/: asked for 2 times
/services: asked for 2 times
/web-design/wake-forest: asked for 2 times
```

Every response carried three headers nobody here had written:

```
Accept-CH: Sec-CH-Prefers-Color-Scheme
Vary: Sec-CH-Prefers-Color-Scheme
Critical-CH: Sec-CH-Prefers-Color-Scheme
```

## Why

`withPayload` adds them, in one rule for `/:path*`, so the admin can render
in the visitor's colour scheme on its first response
(`node_modules/@payloadcms/next/dist/withPayload/withPayload.js`). The rule
covers the whole app, not the admin.

`Critical-CH` says a response made without the hint is not good enough. A
browser that did not send it drops the response it has and asks for the page
again with the hint. Chrome then remembers the hint for the origin, so the
cost falls on the first visit: the one a new visitor makes, and the only one
Lighthouse ever makes. Every page here renders per request, so that visit
waited for the server twice. Throttled to Lighthouse's slow 4G, the home
page's paint went from 2.08 s to 1.55 s with the second request gone.

Nothing looked for it. A returning browser asks once, `curl` asks once, and
a page test in a browser that has been to the site before asks once. The
restart also hid the server's real response time from Lighthouse, which read
the restarted request as answered in 35 ms.

## The rule

- `next.config.ts` passes the finished header rules through
  `clientHintsForAdminOnly` (`src/lib/client-hint-headers.ts`), which moves
  every client-hint header to `/admin/:path*`. Keep it wrapped around
  `withPayload`; `next.config.spec.ts` asks Next's own matcher which paths
  get the headers.
- `e2e/first-visit.spec.ts` counts the document requests of a first visit to
  every sitemap route, each in a browser context of its own. A context that
  has been to the site before cannot see the fault.
- A Lighthouse finding about a redirect on a page that has none is a
  restarted navigation. Count the document requests in a fresh profile
  (`page.on('request')` with `isNavigationRequest()`) and read the response
  headers for `Critical-CH`.
- After a Payload upgrade, read what `withPayload` adds to `headers()`
  again: a rule written for the admin goes to every path of the app that
  hosts it.

## Generalisation

A plugin that wraps the app's config speaks for the whole app, and what it
adds is not in the repository to be read. When a tool reports something the
code does not do, look at what the served response carries, in the state a
first visitor arrives in, before looking at the code again.

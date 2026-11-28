<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Streamed metadata turned every 404 into a 200

**Date:** 2026-11-05
**Category:** react-nextjs

## What happened

Once the frontend layout read `headers()` for the CSP nonce, every page
became dynamic, and every `notFound()` started answering **200** with
`<meta name="robots" content="noindex">`. That covered unknown slugs,
`/styleguide` in production and `/no-such-page`. Next.js renders the styled
not-found page, but crawlers and monitors see a soft 404.

The same URLs returned **404** for `Twitterbot`, which pointed at the cause.

## Why

Next.js 16 streams `generateMetadata` for most user agents: the response
starts inside a Suspense boundary so the shell can flush before metadata
resolves. Once streaming starts, the status line has been sent. A
`notFound()` thrown afterwards, from the page or from `generateMetadata`,
can only render the fallback UI and add `noindex`
(`03-file-conventions/loading.md`, "Status codes"). User agents on the
"HTML-limited bots" list, Twitterbot among them, get blocking metadata
instead, which is why they saw the real 404. Googlebot is not on that list.

## The rule

This app sets `htmlLimitedBots: /.*/` in `next.config.ts`
(`05-config/01-next-config-js/htmlLimitedBots.md`), so metadata blocks for
every client and `notFound()` keeps its 404. It costs nothing here, because
every page already blocks on the same cached reads in the layout.

When checking a 404 with `curl`, also check with a browser user agent;
`curl`'s default agent is not a bot, so it gets the streamed behaviour.

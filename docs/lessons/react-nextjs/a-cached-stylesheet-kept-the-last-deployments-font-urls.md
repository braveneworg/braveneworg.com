<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A cached stylesheet kept the last deployment's font URLs

**Date:** 2026-11-15
**Category:** react-nextjs

## What happened

Chrome's console on the production site showed 34 warnings, all one message:

```
The resource https://www.braveneworg.com/_next/static/media/26d4368bf94c0ec4-s.p.woff2?dpl=dpl_6Rz…
was preloaded using link preload but not used within a few seconds from the
window's load event.
```

The page's `Link` header preloaded both fonts with the current deployment's
id in the query (`?dpl=dpl_8Pn…`). The stylesheet it linked asked for the
same two files with another id (`?dpl=dpl_AZ3…`), a deployment from earlier
in the day. To the browser those are different resources: it fetched every
font twice, and the preloaded copy was never used.

## Why

On Vercel the build has `NEXT_DEPLOYMENT_ID`, and Next.js appends
`?dpl=<id>` to asset URLs. For fonts, `next-font-loader` gets the id as a
loader option and writes it into each `@font-face` `src`.

Webpack's cache on disk finds a module by its file and the position of its
loaders in the config, not by the values of the loader options. Next.js
lists what its cache version depends on (`configVars` in
`node_modules/next/dist/build/webpack-config.js`), and the deployment id is
not in the list. Vercel restores `.next/cache` between builds, so the font
module came out of the cache with the id it was first built with, and the
stylesheet shipped with it. The page's preload is written at request time
from the running deployment's id, so the two disagreed from the second
deployment on.

Two local builds showed it, the second with the first one's cache:

```
NEXT_DEPLOYMENT_ID=dpl_first  pnpm run build   # css: woff2?dpl=dpl_first
NEXT_DEPLOYMENT_ID=dpl_second pnpm run build   # css: woff2?dpl=dpl_first
```

Next 16.5 canary has the same code, so an upgrade does not fix it.

## The rule

- `next.config.ts` passes webpack's config through `keyCacheOnDeployment`
  (`src/lib/webpack-deployment-cache.ts`), which adds the deployment id to
  the cache version. A build with an id starts from a cache of its own; a
  build without one (local, dev, CI) keeps the cache. The cold compile costs
  about ten seconds. Keep the hook; `next.config.spec.ts` pins it.
- Do not quiet a "preloaded but not used" warning with `preload: false` on
  the font. The warning says two URLs disagree; find both and compare them.
- To check a deployment: the `Link` response header of a page and the
  `@font-face` rules of the stylesheet it links must name each font with the
  same `?dpl=` value.

## Generalisation

A build cache is only as correct as its key. Anything a build writes into
its output (a deployment id, a build id, a host name) has to be part of
what the cache is keyed on, and a value that reaches a loader as an option
is not, unless someone puts it there.

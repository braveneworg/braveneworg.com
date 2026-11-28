<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# The dev LCP warning named an image that was already eager

**Date:** 2026-11-19
**Category:** react-nextjs

## What happened

`next dev` forwarded this from the browser on the home page:

```
Image with src "…/media/ncpsweb-phone-1.webp" was detected as the Largest
Contentful Paint (LCP). Please add the `loading="eager"` property if this
image is above the fold.
```

The image it names is the hero's phone screenshot, and `PhoneFrame` already
renders it with `loading="eager"` and `fetchPriority="high"`. The served HTML
said so. There was nothing to add.

## Why

The home page shows that upload twice: in the hero, and again in the case
study teaser four blocks down, where it is lazy, as it should be.

In development `next/image` keeps a module-level map of every image it has
rendered (`allImgs` in `next/dist/shared/lib/get-img-props.js`), keyed by the
`src` it generated, and a `PerformanceObserver` looks the LCP element up in it
by `element.src`. With a `sizes` prop the generated `src` is always the widest
candidate (`w=3840`), whatever `sizes` says. So two renders of one upload
share one key, and the later one wins: the teaser's lazy record replaced the
hero's eager one, and the hero was reported.

It is also a race, which is why it comes and goes. The observer reports when
the image paints. If that is before the teaser has hydrated, the map still
holds the eager record and nothing is logged. From a remote store on a cold
dev server the screenshot paints late, and the warning shows.

## The rule

- `MediaImage` gives an above-the-fold upload (`priority`) its own URL as
  `overrideSrc`. The `src` attribute then is not the generated one, so the
  lookup misses and an eager image is never reported; the browser loads from
  `srcset` as before. A lazy upload keeps the generated `src`, so the warning
  still works where it is true. `media-image.lcp-check.spec.tsx` holds both.
- Before acting on this warning, read `loading` on the element it names. If it
  says `eager`, search the page for the same upload rendered a second time.
- Do not answer it by making the second copy eager: that fetches an image far
  below the fold on every visit to quiet a development message.
- A browser check for it must delay the image past hydration, or the control
  (the fix removed) logs nothing and proves nothing:
  `page.route('**/_next/image**', …)` with a wait of a second or two before
  `route.continue()`. The first two control runs here were silent for that
  reason.

## Generalisation

A warning that names a resource by a key is only as good as the key. When a
message says something the markup contradicts, find how the tool decided
which element it was talking about before changing the element. And when a
control run stays quiet, the check is not yet a check: make the fault appear
on demand first.

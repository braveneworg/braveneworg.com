<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A box read at mount laid the page out during hydration

**Date:** 2026-12-05
**Category:** react-nextjs

## What happened

PageSpeed Insights' phone run of `/work` listed a forced reflow of 30 ms,
unattributed, in one run of nine: the run whose first frame came after
Next's own script had started.

`MainNav` placed its glow in a layout effect by reading the current item's
`offsetLeft`, `offsetTop`, `offsetWidth` and `offsetHeight`. A layout effect
runs as the component hydrates. When the browser has not drawn its first
frame yet, the page has never been laid out, and the first of those reads
makes the browser lay all of it out there and then. Counted in a browser on
the deployed page, the four reads came from outside any observer on a phone
and on a laptop alike, and on a phone the nav is not even shown.

While fixing it I wrote, in the component's comment and in a test's name,
that a `ResizeObserver` never reports an item that is not drawn. I had not
checked. Chromium reports it once, with an empty box.

## Why

Reading a box is not a query, it is an order to finish the layout first.
Whether that is free depends on when it runs, and a component cannot tell
from the inside: after the first frame the layout is already there, before
it the read pays for the whole page.

## The rule

- A component that needs a box as it mounts waits for a `ResizeObserver`'s
  first report, which comes after the browser's own layout, and reads
  inside it. A read at once is for what a visitor has just done (a hover, a
  key press), when the page is already laid out.
- Until that report the server's HTML has to be enough: the nav's current
  item draws its own glow, and the moving one takes over when it has a box.
- `main-nav.spec.tsx` counts the reads at mount and holds them at none.
- What a browser API does for a hidden element is found out in a browser
  before it goes into a comment. The check here was a page script that
  wraps the getters and `ResizeObserver`, run by Playwright against the
  deployed page and a local build, at a phone's width and a laptop's.

## Generalisation

A measurement taken "on mount" is taken at whatever moment hydration
happens to fall, and on the slowest machines that is before the page has
been drawn once. Let the browser say when the layout exists.

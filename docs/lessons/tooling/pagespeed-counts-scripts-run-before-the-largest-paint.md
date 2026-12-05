<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# PageSpeed counts the scripts run before the largest paint

**Date:** 2026-12-05
**Category:** tooling

## What happened

The owner asked for `/work` as close to 100 as it would go. Lighthouse 13 on
a laptop gave the deployed page 100 in every category, phone and desktop.
Nine runs on PageSpeed Insights gave 100 for accessibility, best practices
and SEO every time, 100 for performance on a desktop every time, and for
performance on a phone 97, 99, 100, 97, 100, 98, 100, 100 and 99.

## Why

The raw report of each phone run was read (times in ms from the start of
the navigation; "script" is the start of the long task in which Next's main
chunk runs):

| Score | Last font | Screenshot | First paint | Largest paint | Script | LCP given |
| ----- | --------- | ---------- | ----------- | ------------- | ------ | --------- |
| 97    | 372       | 343        | 1468        | 1468          | 472    | 2434      |
| 99    | 415       | 473        | 452         | 555           | 473    | 2219      |
| 100   | 318       | 399        | 389         | 389           | 407    | 1676      |
| 97    | 622       | 645        | 916         | 916           | 672    | 2409      |
| 100   | 413       | 434        | 468         | 468           | 476    | 1671      |
| 98    | 418       | 437        | 484         | 495           | 491    | 2235      |
| 100   | 363       | 433        | 400         | 414           | 1454   | 1663      |
| 100   | 629       | 623        | 668         | 668           | 683    | 1667      |
| 99    | 497       | 496        | 654         | 654           | 733    | 1351      |

The Largest Contentful Paint a phone run prints is an estimate for a slow
network, and in all nine runs it fell on one side of one line: 1.35 to
1.68 s when the largest paint was observed before that script started, 2.2
to 2.4 s when it came after. That is half a second for the 135 KB of React
and Next, and two to three points. Lighthouse's estimate takes every script
evaluated before the observed paint to have stood in its way (my reading of
its source, from memory; the nine runs agree with it and prove nothing
more).

So the score is a race the page does not start: the first paint waits for
the two preloaded fonts, the fonts and the scripts arrive within some tens
of milliseconds of each other, and whichever is first decides. Total
Blocking Time is that same task, 83 to 171 ms as estimated.

Three things on the page made the race worse or cost time beside it, and
were changed:

- In the 98 run the screenshot had arrived 47 ms before the first paint and
  was painted one frame after it, 4 ms behind the script. `next/image`
  decodes `async` by default, which lets the browser show a frame before
  the picture is ready. `MediaImage` now decodes an above-the-fold upload
  `sync`.
- `MainNav` read its item's box as it mounted: a forced layout of the whole
  page in the middle of hydration (30 ms in the first run).
  See `docs/lessons/react-nextjs/a-box-read-at-mount-laid-the-page-out-during-hydration.md`.
- A CPU profile of a local build's load (Playwright, the DevTools
  `Profiler`, CPU slowed six times) showed 77 ms inside the audit page's
  chunk, on a page that is not the audit page: the header's button
  prefetches it, and `format-usd.ts` built two `Intl.NumberFormat` objects
  as the module loaded. They are built on first use now.

## The rule

- A phone score below 100 on PageSpeed is read run by run before anything
  is changed: the last font's and the screenshot's `networkEndTime`,
  `observedFirstPaint`, `observedLargestContentfulPaint`, and the start of
  the long task in `main-thread-tasks`. A largest paint after that task is
  the race lost, not a slower page.
- An image that can be the largest paint is decoded with its frame
  (`MediaImage` with `priority`).
- Nothing costly runs as a module loads in code a client chunk can hold: a
  chunk is evaluated when it is prefetched, on pages that never use it.
- Insights are not the score. Three were read and left alone, each for a
  stated reason. "Improve image delivery" (19 KiB on the third screenshot)
  compares the file with the image's CSS size and ignores the phone's pixel
  ratio of 1.75; the 750-pixel file is the right one for a 648-pixel slot.
  "Legacy JavaScript" (12 KiB) is Next's own polyfill module in its main
  chunk. "Reduce unused JavaScript" is React and Next.

## Not changed, and why

- The document holds the page's stylesheet four times: once as styles,
  twice in the data React hydrates from, and once more in a second copy of
  that data which `partialPrefetching` embeds for the client's cache
  (`app-render.js`, "embedded in the initial RSC payload"). 223 KB of 398 KB
  before compression, 33 KB sent. Parsing it comes before the first paint
  but while the fonts are still on their way, so it is not what the paint
  waits for. Taking `partialPrefetching` off would change how every link
  prefetches; that is a decision of its own.
- The race itself. Winning it every time means the fonts arriving sooner
  (smaller files, or a first paint that does not wait for them, which the
  owner has ruled out) or the page's headers leaving the server before the
  page is rendered, which a page that blocks for its nonce cannot do.

## Generalisation

When a score moves with no deploy between runs, the runs themselves are the
experiment: tabulate what differs between a good one and a bad one before
proposing a cause. Here one column sorted all nine.

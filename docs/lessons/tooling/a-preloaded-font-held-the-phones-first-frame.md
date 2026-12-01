<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A preloaded font held the phone's first frame

**Date:** 2026-11-30
**Category:** tooling

## What happened

With the styles written into the page
(`pagespeed-gives-a-phone-page-one-prompt-frame.md`) the owner still read a
Speed Index of 4.3 s for the home page on PageSpeed Insights' phone run.
Thirty phone runs of the deployed site that day, ten of the home page and
five each of `/privacy`, `/contact`, `/services` and `/blog`, came out in
two groups:

| First paint, after the document | Runs | Speed Index  |
| ------------------------------- | ---- | ------------ |
| 96 to 343 ms                    | 19   | 0.9 to 1.4 s |
| 1139 to 1162 ms                 | 8    | 2.3 to 3.3 s |
| 2156 to 2158 ms                 | 3    | 3.3 to 4.0 s |

The late paints stand 1.14 s and 2.16 s after the document, to within 25 ms,
on every route. Nothing on the page takes a second: by then it had loaded.

## Why

Two things were read from each raw report: when the two fonts arrived, and
when the first long task after them ended (the first layout of the page).

- The fonts arrived 38 to 181 ms after the document (once, 9.3 s). When
  the later one took 80 ms or more, seven runs of ten were late. Under
  80 ms, four of twenty were, and in those the first layout took 40 to
  72 ms where the others took 18 to 35.
- Every run whose first layout had ended within 100 ms of the document
  was painted at once. Every run where it ended after 150 ms was late.

The page had about 120 ms after its document to finish a first frame, and
the fonts used up a varying part of it. The response preloaded both, and
Chromium holds the first paint for a preloaded font until it arrives, for
100 ms at most (`AddPendingFontPreload` and `kMaxFCPDelay` in
`render_blocking_resource_manager.cc`; a preload in a `Link` header counts,
`preload_helper.cc`). A real phone loses at most that 100 ms. PageSpeed's
machine loses a second or two, and what makes it so is not in a report. The
nearest thing found in Chromium is the display compositor sending a page
one frame opportunity a second once it stops answering them or has frames
waiting undrawn (`ShouldSendBeginFrame` in
`compositor_frame_sink_support.cc`); that is a reading, not a finding.

The lesson before this one kept the preload because, it said, a font that
swaps in moves the page by 0.14 on a phone. That number could not be found
again. On the deployed pages, with the preload taken out of the response
and the fonts 80 to 400 ms late:

| Screen                    | Routes | Layout shift                     |
| ------------------------- | ------ | -------------------------------- |
| Phone, 360 to 430 px wide | 10     | 0 (once 0.005, 430 px)           |
| Laptop, 1350 px           | 12     | 0.001 to 0.006; a town page 0.04 |
| Phone, fonts 1.2 s late   | 12     | up to 0.05, preloaded or not     |

On a phone the fallback faces `next/font` makes put every line where the
fonts put it: an icon after a link moves a few pixels and nothing else
does. On a laptop the header's row moves 11 px and a town page's heading
wraps onto another line. The 0.14 was measured once, in one setup, and
written down as a property of the fonts.

## The rule

- Neither font is preloaded (`preload: false`, the frontend layout);
  `layout.spec.tsx` pins it and `e2e/first-paint.spec.ts` holds every
  sitemap route to a response and a head with no font preload.
- From `md` up the first paint still waits for the fonts, as it did.
  `HoldPaintForFonts` (`src/components/layout/font-loads.tsx`) asks
  `document.fonts` for both from the `<head>` on those screens: Chromium
  holds the paint for a load a script begins before `<body>` opens
  (`AddImperativeFontLoading`), under the same 100 ms. It has to stay in
  the head, after the inlined styles that declare the fonts.
- On a phone nothing waits. `StartFontLoads` asks for both fonts first
  thing in `<body>`, where a load holds no paint, so they are on their way
  before the first layout and a font in the cache is there for it.
- Both halves are held on every sitemap route by `e2e/first-paint.spec.ts`
  (a phone starts both fonts and none before the body; a laptop starts
  both before it).
- A change that puts work between the document and the first frame on a
  phone (a preload, a script in the head, a stylesheet) is tried on
  PageSpeed Insights before it is called done, over ten runs or more: one
  run in three was late here with nothing changed between them.
- To judge a phone run, read `observedFirstPaint` against the document's
  `networkEndTime`, then each font's `networkEndTime` and the
  `main-thread-tasks` between the two. A paint 1.14 s or 2.16 s after the
  document is the missed frame.
- What this buys is known only from PageSpeed runs of the deployed site.
  Measured here, on a production build with the fonts 60 ms and the scripts
  90 ms late: a phone's first paint 78 to 98 ms after the document, before
  either font, with no layout shift on six routes; a laptop's after the
  fonts, as before.

## Generalisation

A number recorded as the reason not to do something is a measurement like
any other: it has a setup, and it was taken once. When the question comes
back, measure it again before leaning on it, on the page as deployed, and
vary the one thing it is said to depend on.

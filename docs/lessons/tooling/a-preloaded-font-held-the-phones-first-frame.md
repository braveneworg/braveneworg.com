<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A preloaded font held the phone's first frame, and had to stay

**Date:** 2026-11-30
**Category:** tooling

## What happened

With the styles written into the page
(`pagespeed-gives-a-phone-page-one-prompt-frame.md`) the owner still read a
Speed Index of 4.3 s for the home page on PageSpeed Insights' phone run.
Thirty phone runs of the deployed site, ten of the home page and five each
of `/privacy`, `/contact`, `/services` and `/blog`, came out in two groups:
nineteen painted 96 to 343 ms after the document (Speed Index 0.9 to
1.4 s), and eleven painted 1.14 s or 2.16 s after it (2.3 to 4.0 s).

The two preloaded fonts looked like the cause. Chromium holds the first
paint for a preloaded font, for 100 ms at most, and they arrived 38 to
181 ms after the document; when the later one took 80 ms or more, seven
runs of ten were late. So the preload was taken out for phones: the page
painted at once in the fallback faces and the fonts swapped in, while from
`md` up a script in the head still held the paint for them. It was merged
and deployed, and the same thirty runs were made again:

|                           | Fonts preloaded | Preload off for phones |
| ------------------------- | --------------- | ---------------------- |
| Late first paint          | 11 of 30        | 8 of 30                |
| Speed Index over 2 s      | 11 of 30        | 9 of 30                |
| Layout shift, `/services` | 0               | 0.136, every run       |
| Layout shift, other four  | 0 to 0.006      | 0.001 to 0.013         |
| Performance, `/services`  | 99 to 100       | 90 to 96               |

The change bought three runs in thirty, which thirty runs cannot tell from
chance, and it cost `/services` a layout shift past the 0.1 a page is
allowed. It was reverted the same evening.

## Why

- The fonts were one thing that could use up the 120 ms or so that machine
  gives a page for its first frame. They were not the only one. With no
  font in the way, three late runs were read task by task, and in each a
  single task of 84 to 99 ms ran within 100 ms of the document, where a
  prompt run's longest is 30 to 50. The first layout of the whole page,
  and script that gets in before it, miss the frame as well.
- The lesson before this one had the layout shift right: 0.14 on
  `/services` on a phone. It was measured again here on a Mac, read 0
  there, and was written off as a number taken once.
  `docs/lessons/testing/a-layout-shift-read-on-a-mac-was-not-the-phones.md`
  has that mistake.
- What makes that machine draw a late page a second later is not in a
  report. The nearest thing found in Chromium is the display compositor
  sending a page one frame opportunity a second once it stops answering
  them or has frames waiting undrawn (`ShouldSendBeginFrame`,
  `compositor_frame_sink_support.cc`). That is a reading, not a finding.

## The rule

- The fonts stay preloaded. `layout.spec.tsx` pins it and
  `e2e/first-paint.spec.ts` holds every sitemap route to a response that
  preloads both.
- Do not take a font out of the first paint's way on any screen: not with
  `preload: false`, and not with a script that starts the fonts after
  `<body>` opens. Chromium holds the paint for a font only when its
  preload, or a script's `document.fonts.load`, comes before the body
  (`render_blocking_resource_manager.cc`), and a page painted without its
  fonts moves when they arrive.
- About one phone run in three of this site is late on PageSpeed Insights
  with nothing wrong on the page, and a late run reads 2.3 to 4.3 s. One
  run says nothing; read ten or more, and count the late ones.
- To judge a phone run, read `observedFirstPaint` against the document's
  `networkEndTime`, then each font's `networkEndTime` and the
  `main-thread-tasks` between the two. A paint 1.14 s or 2.16 s after the
  document is the missed frame.
- A change made for that number is read on PageSpeed before it is called
  done, all of the report and not the one metric: thirty runs before and
  thirty after, with the layout shift and the performance score of each
  route beside its Speed Index.
- What is left to try is the cost of the first frame itself. Skipping the
  layout of blocks below the fold (`content-visibility: auto`) cut it by a
  quarter in a local trial and clips anything that overflows its block; it
  was not shipped.

## Generalisation

Finding one cause of a failure that comes and goes is not finding the
cause. Before changing what visitors see for it, work out how many of the
failures it explains, and say what the change costs if it explains fewer.

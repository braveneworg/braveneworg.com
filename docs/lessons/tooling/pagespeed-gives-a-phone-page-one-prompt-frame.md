<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# PageSpeed Insights gives a phone page one prompt frame

**Date:** 2026-11-29
**Category:** tooling

## What happened

The owner asked for a Speed Index under two seconds on PageSpeed Insights'
phone run. The home page read 4.3 s there, with the page loaded at 0.85 s
and its first frame drawn at 2.5 s. An earlier lesson
(`pagespeed-draws-a-phone-pages-first-frame-late.md`) had put that gap down
to the test machine, on the strength of two pages: nextjs.org, which showed
it, and example.com, which did not. Two pages could not say what the
difference was, and the page was left as it was.

## Why

Fourteen pages were run on PageSpeed that day and the raw report of each was
read (times in ms from the start of the navigation, phone run):

| Page                     | Document arrived | First paint | What the paint waited for            |
| ------------------------ | ---------------- | ----------- | ------------------------------------ |
| example.com              | 19               | 42          | nothing                              |
| text.npr.org             | 507              | 547         | nothing: its styles are in the page  |
| gov.uk                   | 39               | 113         | a stylesheet, there at 98            |
| a Wikipedia article      | 39               | 142         | a stylesheet, there at 89            |
| jakearchibald.com        | 112              | 294         | a stylesheet (172), a preloaded font |
| this site, `/`           | 343              | 2510        | stylesheets (391, 481), fonts (468)  |
| this site, `/privacy`    | 356              | 1504        | stylesheets (439, 489), fonts (556)  |
| nextjs.org               | 104              | 1260        | stylesheets (191), a 96 ms task      |
| astro.build              | 140              | 2296        | stylesheets (274)                    |
| svelte.dev               | 96               | 2261        | stylesheets (241)                    |
| news.ycombinator.com     | 326              | 2487        | a stylesheet (642)                   |
| web.dev                  | 409              | 1548        | stylesheets (469); not worked out    |
| zachleat.com, css-tricks | 122, 88          | 1282, 2322  | not worked out                       |

The five pages drawn within 0.2 s of their document needed nothing but the
document, or had their stylesheet within 60 ms of it. Every other page was
drawn one or two seconds later, and of those only nextjs.org and web.dev
had their stylesheets that soon. In the late reports the main thread's
tasks after the load stand 1.02 to 1.03 s apart (this site: 1487 and 2510;
astro.build: 1267 and 2296; Hacker News: 1464 and 2487), with the one
before them 100 to 137 ms after the document. That is the whole of what
was measured. The reading put on it here, which nothing in a
report can prove: on that machine a page that is not ready for its first
frame gets the next one a second later, and a first frame that cannot be
finished in time, a second after that. The desktop run of the same test
shows none of it.

Lighthouse's Speed Index on that run was 1.4 times the observed one plus
0.4 times an estimate near the first contentful paint (4309 = 1.4 × 2514 +
789), so a Speed Index under 2 s needs the first frame inside the first
second, which is the prompt one or none.

This site missed it by little: its two stylesheets and two preloaded fonts
were still arriving 138 ms after the document. Chromium also holds the
first paint for a preloaded font, for at most 100 ms once nothing else
blocks (`kMaxFCPDelay` in `render_blocking_resource_manager.cc`).

## The rule

- `experimental.inlineCss` is on (`next.config.ts`): the styles are in the
  document, and no stylesheet stands before the first paint.
  `next.config.spec.ts` pins the flag.
- With nothing to wait for, a browser paints a page that is still arriving.
  Served in pieces 70 ms apart, the home page was painted as a header, then
  with a hero that grew: layout shifts of 0.03 to 0.16. `WaitForPageEnd`
  holds the first paint for `PageEnd`, the last element the layout writes
  (`src/components/layout/page-end.tsx`), and every route then measured 0.
  `e2e/first-paint.spec.ts` holds every sitemap route to both: styled with
  every request but the document refused, and held for its last element.
- The fonts stay preloaded. With `preload: false` the first paint came
  sooner still, in the fallback font, and the swap to the real one moved
  the page: 0.14 on `/services` on a phone and 0.16 on a case study on a
  laptop, with the fallback `next/font` makes. That is a decision about
  the fonts, and the owner's.
- To judge a PageSpeed phone run, read `observedFirstPaint` against the
  document's `networkEndTime` (`audits['network-requests']`, first item).
  Under 0.2 s apart is the prompt frame. A second or more is a miss, and
  the next thing to read is what the page was still waiting for at 0.1 s:
  the requests that had not ended, and the first long task.
- A local Lighthouse run cannot show any of this: its phone run draws the
  page before the load event whatever the page waits for.
- Whether this site now makes the prompt frame is known only from a
  PageSpeed run of the deployed page. If it does not, the two fonts are
  what the first paint still waits for.

## Corrected (2026-11-30)

Read on PageSpeed after the deployment, the page made the prompt frame in
nineteen runs of thirty; in the other eleven the two preloaded fonts, or
the first layout after them, came too late for it. The preload was then
taken out for phones, and that was a mistake: eight runs of thirty were
still late, and `/services` moved by 0.136 when its fonts swapped in, the
shift this lesson had measured. The preload was put back the same evening
and every rule above stands.
`a-preloaded-font-held-the-phones-first-frame.md` has both sets of runs.

## Generalisation

Two samples that differ in everything explain nothing. Before calling a
number the machine's, find pages on the same machine that do not show it
and line up what they have in common; a dozen runs of a free test cost
less than one wrong conclusion kept for two days.

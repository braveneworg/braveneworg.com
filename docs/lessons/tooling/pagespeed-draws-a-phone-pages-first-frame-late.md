<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# PageSpeed Insights draws a phone page's first frame late

**Date:** 2026-11-27
**Category:** tooling

## What happened

PageSpeed Insights gave the home page 96 for performance on a phone, and
100 for everything else. Lighthouse 13 on a laptop, against the same live
page, gave 99 or 100. The owner's number could not be reproduced: not with
the processor slowed eight times, not in Linux headless Chromium on one
core, a third of a core, or software graphics.

## Why

The raw report PageSpeed's page receives holds the timings its machine
observed. On five runs of this site the first frame was drawn 1.4 to
2.5 s after the start. In the two whose raw report was read, the page had
loaded by 0.6 to 0.7 s and the main thread was idle from then until the
frame. nextjs.org showed the same gap (loaded at 0.8 s, drawn at 2.3 s);
example.com, which runs no script, drew at 0.05 s. The desktop run of the
same test drew before the load event.

Lighthouse's Speed Index is built from the observed one, so a frame drawn
at 2.5 s reads as 4.3 s and costs two to three points on its own. The
score moved between 96 and 99 from one run to the next with no deploy in
between.

Two things on the page then made it worse, and were fixed
(`browser-sentry.ts`, `analytics-consent.ts`): the Sentry SDK started at
the first idle moment after load, which on that machine is the moment the
first frame appears, and its start is the page's longest task; and the
consent banner arrived after hydration.

## The rule

- A score from PageSpeed Insights is checked on PageSpeed Insights. A
  local Lighthouse run says whether a change helps, never what PageSpeed
  will print.
- Read more than one run before calling a number a regression: four
  runs of an unchanged page here gave 96, 96, 99 and 97.
- When the score and the page disagree, read the report's observed
  timings (`audits.metrics.details.items[0]`: `observedLoad`,
  `observedFirstContentfulPaint`) and `audits['main-thread-tasks']`. A
  first paint long after the load event with nothing running between
  them is the test machine, not the page.
- The owner holds the site to 100 on a phone, read on PageSpeed Insights
  (2026-11-28; the budgets are in `src/app/AGENTS.md`). On the runs read
  here the late first frame alone cost two to three points, so a run below
  100 is first read for its observed timings: only what the page itself
  adds to them is the page's to fix.

## Corrected (2026-11-29)

"The test machine, not the page" was half of it. Eleven more pages run on
PageSpeed showed which pages that machine draws at once: those whose
document is enough to paint them. The page has a part in it after all, and
`pagespeed-gives-a-phone-page-one-prompt-frame.md` has the table, what was
changed and how to read a run. The rules above still hold.

## Generalisation

A lab score is a measurement of a page on a machine. Before changing the
page, find out which of the two the number is about: run the same test on
a page that could not have the fault.

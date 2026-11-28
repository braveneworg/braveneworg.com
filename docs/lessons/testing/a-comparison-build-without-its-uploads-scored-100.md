<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A comparison build without its uploads scored 100

**Date:** 2026-11-27
**Category:** testing

## What happened

To judge a change to how two photographs load, unchanged `main` was built
in a second checkout and served beside the branch, both on one throwaway
database, and Lighthouse's phone preset was run against each. `main`
scored 100 on `/about` and on a town's page and the branch 95: the change
looked like a loss of five points.

## Why

The seed writes its uploads into the `media/` folder of the checkout it
runs from. The second checkout had the database's Media documents and none
of the files, so every `/_next/image` request there answered with a 57-byte
error. With no photograph to draw, the page's largest element was its h1,
painted at once. Lighthouse reports a failed image nowhere in the
performance category.

With `media/` copied across, `main` scored 87 to 95 on the same pages and
the branch 95 to 97.

## The rule

- Two builds compared on one database also share one `media/` folder: copy
  it into the second checkout before the first run.
- Before reading a score, read what was measured. In the report's JSON,
  `audits['lcp-breakdown-insight']` names the largest element, and
  `audits['network-requests']` gives each image's `transferSize`. An h1
  where a photograph was expected, or an image of a few dozen bytes, means
  the page under test is not the page.
- Compare builds on one machine, run for run (base, branch, base, branch),
  at least three times. The first run after a build is slower: the
  optimiser has not made its files yet.
- A local `next start` speaks HTTP/1.1. Lighthouse's phone estimate for a
  page whose largest element is an image comes out about half a second
  worse than on the deployed site, so local numbers compare with local
  numbers only.

## Generalisation

A baseline is a measurement too, and it can be wrong in the direction that
flatters it. When the control beats the change by more than the change
could explain, check that the control ran the same page.

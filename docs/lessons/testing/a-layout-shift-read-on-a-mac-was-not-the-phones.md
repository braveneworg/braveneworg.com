<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A layout shift read on a Mac was not the phone's

**Date:** 2026-11-30
**Category:** testing

## What happened

An earlier lesson kept the fonts preloaded because a font that swaps in
after the first paint moved `/services` by 0.14 on a phone. Before taking
the preload out for phones, that shift was measured again: Playwright's
Chromium on a Mac, the deployed pages with the preload removed from the
response, ten routes at four phone widths, the fonts 80 ms to 1.2 s late.
It read 0 almost everywhere. The 0.14 was written off as a number taken
once, the change was merged, and PageSpeed Insights then read 0.136 on
`/services` on every phone run, with "Web font loaded" as the cause. The
change was reverted
(`docs/lessons/tooling/a-preloaded-font-held-the-phones-first-frame.md`).

## Why

The fallback faces `next/font` makes are Arial with its measurements
adjusted: `src: local("Arial")` with `size-adjust` and the ascent and
descent overridden. They set a line where the font will only on a machine
that has Arial. A Mac has it. PageSpeed's machine is Linux, and an Android
phone has no Arial either; there the adjusted face is skipped, the text is
first set in whatever sans-serif the system has, and it wraps differently
until the font arrives. That the machine lacks Arial was not checked; it
is what the two readings point to.

So the measurement asked a question about phones of a machine that could
not answer it, and its answer was taken over a number that had been right.

## The rule

- A layout shift that depends on a fallback font is read where the
  visitor's fonts are: Chromium on Linux without Arial at the least (the
  CI runner, or a container), and PageSpeed Insights for the last word. A
  reading from a Mac says what a Mac does.
- Before a measurement is used to overturn an earlier one, find out why
  the two differ. "It could not be reproduced" is a finding about the
  second setup until the first has been run again as it was.
- A change that cannot be read where it matters before it is deployed
  goes out with the check named beforehand and the revert ready: here,
  thirty PageSpeed runs straight after the deployment, which is what
  caught it.

## Generalisation

A measurement answers for the machine it was taken on. When the question
is about someone else's machine, list what differs between the two that
the result could depend on (fonts, processor, network) before trusting it.

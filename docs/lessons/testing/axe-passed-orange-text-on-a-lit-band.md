<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# axe passed orange text that failed on a lit band

**Date:** 2026-11-19
**Category:** testing

## What happened

The hero's eyebrow was changed from pale blue to the board's orange,
`#F97316`. On the navy token, `#0B2545`, that is 5.5:1, so it was written
down as passing, and `e2e/a11y.spec.ts` agreed: axe found no violation on
any sitemap route.

A screenshot of the eyebrow with its text painted out said otherwise. The
lightest pixel behind it on `/contact` on a phone was `rgb(29, 64, 117)`,
and the orange on that is 3.67:1. Ten of the measured routes were under
4.5:1.

## Why

The band is not flat navy. `band-glow` is a background image, the signal
rings and the headline's spotlight are pseudo-elements, and on a phone the
glow sits behind the text because the phone frame is hidden. All three
lighten the ground.

axe computes contrast from colours it can read: the element's `color` and
the nearest `background-color`. A gradient or a pseudo-element painted
between the two is not a colour it can resolve, so the check is reported as
incomplete, not as a violation, and the test passes. The pale blue it
replaced had so much room (8:1 on the token) that nobody had needed to ask.

## The rule

- Text on a hero band is the lighter orange, `orange-light`, which measures
  5.1:1 at the worst pixel. `orange` on navy is for rules and fills only.
- `e2e/eyebrow-contrast.spec.ts` measures the eyebrow on every sitemap
  route, on a phone and on a laptop: its computed colour against the
  lightest pixel painted behind it, read from a screenshot with the text
  painted out. The hero marks the line `data-eyebrow` for it.
- A contrast ratio worked out from two tokens is a claim about a flat
  ground. For text over a gradient, an image or a pseudo-element, measure
  the pixels before writing the number down.
- Run a new measuring spec once against the colour it is meant to refuse.
  This one failed on the board's orange and passed on the lighter one.

## Generalisation

An accessibility scanner that passes says "nothing I could measure failed".
What it could not measure is listed as incomplete, and a green run does not
show that list. Anything drawn with a gradient or a pseudo-element is on it.

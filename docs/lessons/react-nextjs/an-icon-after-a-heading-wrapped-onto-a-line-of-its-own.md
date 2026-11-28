<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# An icon after a heading wrapped onto a line of its own

**Date:** 2026-11-15
**Category:** react-nextjs

## What happened

A heading that is a link ends in an arrow (`HeadingLink`). The first version
drew the arrow in an empty inline `<span>` with left padding, the icon
absolutely positioned inside it, on the theory that an inline box with no
characters gives the line nothing to break at:

```tsx
<span className="relative pl-[1.1em]">
  <ArrowRight className="absolute top-1/2 right-0 size-[0.8em] -translate-y-1/2" />
</span>
```

Every unit spec passed, and so did a rendered audit of all 35 heading links
at four widths. A sweep of one heading through every width from 60px to
520px then found the arrow alone on the last line at 216 of 461 widths in
Chromium: wherever the words fitted the line and the arrow's padding did
not. The same markup in WebKit drew the arrow over the last letters when the
last word was wider than the column.

## Why

Two wrong beliefs, and one check that could not see either.

- A browser does break before an inline box that has padding and no text.
  The same is true of any icon in the flow: CSS gives a soft wrap opportunity
  before and after every replaced element or inline-block, even next to a
  no-break space.
- The audit asked whether the arrow stood on the link's last line. An arrow
  that has wrapped alone _is_ the link's last line, so the check passed
  exactly when it should have failed. And four viewport widths are four
  samples of a fault that depends on the width to the pixel.

## The rule

- To keep an icon beside the word before it, open the icon's wrapper with a
  word joiner (U+2060) and set the wrapper `white-space: nowrap`. Nothing
  breaks between the last word and the joiner, and nothing breaks inside the
  wrapper. The `word-joined` utility in `globals.css` does both, and writes
  the joiner from CSS so it stays out of `textContent` and the accessible
  name. (As a Tailwind class, `before:content-['\2060']` in a JSX attribute
  fails oxlint as an octal escape.) A no-break space does the same but is as
  wide as a space, and a link's hover underline runs under it.
- Keep the icon in the flow (`inline`, a margin, `vertical-align`). An
  absolutely positioned icon in an inline box is placed differently by each
  engine once that box fragments.
- Measure a wrap against the text, not against the element that wraps: the
  line of the last letter (a `Range` over it), compared with the icon's box.
  `e2e/heading-links.spec.ts` does this on every sitemap route.
- When a fault depends on width, sweep the widths on one element (set its
  `style.width` in a loop) in Chromium, WebKit and Firefox. A handful of
  viewport sizes is not a wrap test.

## Generalisation

A check built from the thing under test agrees with it. Before trusting a
green result, ask what the check would have printed had the fault been
there.

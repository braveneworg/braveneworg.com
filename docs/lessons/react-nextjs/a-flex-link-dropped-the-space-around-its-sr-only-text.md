<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A flex link dropped the space around its screen-reader-only text

**Date:** 2026-11-07
**Category:** react-nextjs

## What happened

The case-study teaser's link reads "Read the case study" on screen and "Read
the North Carolina Pro Services case study" to a screen reader:

```tsx
<Link className="md:inline-flex … …">
  Read the <span className="sr-only">{client} </span>case study
</Link>
```

On a phone it rendered correctly. From `md` up, where the link becomes the
design's navy button through `md:inline-flex`, it rendered "Read thecase
study". The unit spec passed: it checks the accessible name, which was right.

## Why

In a flex container every run of text becomes an anonymous flex item, and
the whitespace between items is not rendered. "Read the " lost its trailing
space, the absolutely positioned `sr-only` span sat between the two runs, and
"case study" started flush against "the". Any `flex` or `inline-flex` element
whose children mix text and inline elements has the same problem.

## The rule

- When a link or button is a flex container, wrap its text in one `<span>`
  so the words stay one inline box, and put only real items (an icon, the
  text) directly in the flex container.
- A responsive `md:inline-flex` changes layout without changing the DOM, so
  the unit spec cannot see it. Check such elements in a desktop screenshot
  before calling them done.

## Generalisation

An accessible name test proves what assistive technology hears, not what the
page shows. Layout-only changes need a rendered check at every breakpoint
they touch.

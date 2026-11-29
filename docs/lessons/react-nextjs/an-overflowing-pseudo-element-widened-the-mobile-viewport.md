<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# An overflowing pseudo-element widened the mobile viewport

**Date:** 2026-11-08
**Category:** react-nextjs

## What happened

On a phone the home page scrolled sideways, the fixed Call / Get-audit bar
ran past the right edge of the screen, and the sticky header seemed not to
stick. Every other route was fine. Nothing in the DOM measured wider than
the viewport: a scan of every element's bounding box found only the action
bar itself, at 545px on a 390px screen.

## Why

The landing hero's spotlight is a `::before` pseudo-element with
`inset: -50%`, so it is twice the width of the headline box and pokes out
past the band on both sides. Pseudo-elements never appear in
`querySelectorAll`, so an element scan cannot see them. The overflow still
counts: a mobile browser (and Playwright's device emulation) grows the
_layout_ viewport to fit the widest content, here 545px, while the visual
viewport stays at 390. `position: fixed` and `position: sticky` are sized
and pinned against the layout viewport, so the bar spanned 545px and the
header stayed at the top of a page the user could pan across. On a desktop
viewport the same page merely gets a horizontal scrollbar.

## The rule

- A decorative pseudo-element that extends past its band must be clipped
  by that band. Use `overflow-x-clip` when something else is meant to cross
  the band's bottom edge (the hero's phone frame): `clip` on one axis leaves
  the other visible and creates no scroll container, which `overflow-hidden`
  would not.
- When a fixed or sticky element misbehaves only on a phone, check
  `window.innerWidth` against `document.documentElement.clientWidth` first.
  If they differ, something overflows; hide top-level sections one at a time
  until `scrollWidth` drops, then read `getComputedStyle(el, '::before')` /
  `'::after'` for the sections that remain, because the culprit may not be
  an element at all.

## Generalisation

A symptom on the fixed chrome is usually a cause in the scrolling content.
Measure the layout viewport before touching the thing that looks broken.

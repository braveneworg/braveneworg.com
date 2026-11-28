<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# tailwind-merge read a custom `text-*` size as a colour and dropped it

**Date:** 2026-11-07
**Category:** tooling

## What happened

The Blueprint design sets sizes outside Tailwind's scale, so `globals.css`
added `--text-13` … `--text-56` to the theme. `Text` composed them with
`cn()`:

```tsx
cn('font-text', 'text-17 leading-normal', 'text-ink');
```

The `text-17` never reached the DOM. The spec asserting the class failed, and
in `Heading`, where the size came after the colour, `text-ink` was the one
that vanished instead: the heading rendered at the right size in the wrong
colour, and no test had been written for the colour.

## Why

`tailwind-merge` resolves conflicts from its own copy of the default theme. It
knows `text-xs` … `text-9xl` as font sizes; any other `text-<word>` it treats
as a text colour. `text-17` and `text-ink` therefore landed in one group, and
the later class won. Nothing warned: the output is a valid class string.

## The rule

- `src/lib/utils.ts` builds `cn()` with `extendTailwindMerge`, registering
  every custom font size under `theme.text`. A new `--text-*` token in
  `globals.css` must be added to that list, or it conflicts with every text
  colour.
- `src/lib/utils.spec.ts` pins it: a custom size next to a colour keeps both;
  two custom sizes collapse to the last.
- The same applies to any custom token whose utility prefix doubles as a
  colour utility (`bg-*`, `border-*`, `text-*`, `ring-*`): a theme key the
  merger does not know is a colour to it.

## Generalisation

A class-merging library has a model of the framework's theme, not the
project's. Extend the model whenever the theme grows, and write the test
that would notice the dropped class, because the browser will not complain.

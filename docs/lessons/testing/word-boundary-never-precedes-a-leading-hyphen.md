<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# `\b` never matches before a class that starts with a hyphen

**Date:** 2026-11-08
**Category:** testing

## What happened

A spec checked that the case-study phone slot carried both a negative margin
and the lifted shadow by matching the element's `className`:

```ts
expect(slot?.className).toEqual(expect.stringMatching(/\b-mt-14\b.*\bshadow-lift\b/));
```

The component was right. The assertion failed anyway.

## Why

`\b` is a boundary between a word character and a non-word character. In
`"shrink-0 -mt-14 overflow-hidden"` the characters either side of the `-` in
`-mt-14` are a space and a hyphen: both non-word, so there is no boundary and
`\b-mt-14` can never match. Any Tailwind class with a leading hyphen (negative
margins, negative insets, `-translate-*`) has the same problem.

## The rule

- Assert classes with `classList.contains(...)` or `toHaveClass(...)`, which
  compare whole tokens, rather than with a regular expression over
  `className`.
- When a regular expression is unavoidable, anchor a leading-hyphen class
  with `(^|\s)` and `(\s|$)`, never `\b`.

## Generalisation

A word boundary is a property of the characters, not of the token you have
in mind. Match tokens as tokens.

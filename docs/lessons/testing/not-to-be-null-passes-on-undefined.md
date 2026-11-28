<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# `not.toBeNull()` passed on `undefined`

**Date:** 2026-11-21
**Category:** testing

## What happened

Three specs checked that a link ends in its arrow by looking in the link's
last child:

```ts
expect(link.lastElementChild?.querySelector('svg.lucide-arrow-up-right')).not.toBeNull();
```

All three were green, and one of them had been since 2026-11-15. A review of
the outside-link work read the line and saw that it cannot fail in the case
it is there for: a link with no element inside it has no `lastElementChild`,
the optional chain stops and hands back `undefined`, and `undefined` is not
`null`.

Each had been watched to fail before its code was written, which is why
nobody doubted them. They failed then for other reasons: the component did
not exist yet, or the last child was there and held the wrong arrow. A link
with no last child at all, the plainest way to have no arrow, was never
tried.

## Why

`querySelector` answers `null` for "not found", so `not.toBeNull()` reads as
"found". An optional chain in front of it adds a second way to find nothing,
and that way answers `undefined`. The matcher was written for the call and
applied to the chain.

## The rule

- Do not put `not.toBeNull()` or `not.toBeUndefined()` on an expression
  with `?.` in it. Each lets the other kind of nothing through.
- To say "this is there", count it:
  `expect(parent?.querySelectorAll(selector)).toHaveLength(1)`. A chain that
  stopped gives `undefined`, which has no length, and the test fails.
  Where the element itself is wanted, `toBeInstanceOf(Element)` or
  jest-dom's `toBeInTheDocument()` refuse both.
- Watching a test fail once shows it can fail one way. For a "found it"
  assertion, also ask what it says when the thing looked in is missing.

## Generalisation

A negative assertion names one value that must not turn up, and passes for
every other. When the expression can come to nothing in two ways, say what
must be there, not what must not.

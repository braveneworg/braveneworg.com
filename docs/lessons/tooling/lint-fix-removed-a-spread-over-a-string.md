<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# The lint fix removed a spread over a string

**Date:** 2026-11-28
**Category:** tooling

## What happened

A check that every letter of a string is one of a set was written with a
spread:

```ts
[...code.slice(prefix.length)].every((letter) => letters.includes(letter));
```

The type check and the unit tests passed. Then `pnpm run lint`, the third
command of the gate, rewrote the line and exited 1 for an unrelated warning
in another file:

```ts
code.slice(prefix.length).every((letter) => letters.includes(letter));
```

A string has no `every`. Once the warning was fixed the lint passed, and
the rewritten line was still in the tree: fourteen tests failed on
`code.slice(...).every is not a function`, and they were only seen because
a spec happened to be run again.

## Why

`pnpm run lint` is `oxlint --fix`, and a fix that drops a "useless" spread
is only safe when the value is already an array. Here it was a string, and
the spread was what made it one. The gate runs lint after the type check
and the tests, so a fix that changes behaviour lands after everything that
could have noticed it.

## The rule

- After `pnpm run lint`, read `git status`. If the lint changed a file that
  was not being formatted on purpose, read its diff, and run the type check
  and the tests again: the gate is green only when a whole pass changes
  nothing.
- Turn a string into its letters with `Array.from(text)`, which says what
  it is for and which the fix leaves alone.
- The harness says when a command has changed a file already read. That
  note after a lint run is the sign to look.

## Generalisation

A step that both checks and rewrites is two steps. Its exit code speaks for
the check; what it wrote is new code that nothing has run yet.

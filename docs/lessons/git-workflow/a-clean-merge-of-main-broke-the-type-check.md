<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A clean merge of `main` broke the type check

**Date:** 2026-11-21
**Category:** git-workflow

## What happened

PR #74 mirrored the live town pages into the seed. Its seventeen links to
other businesses' websites were written with the seed's link helper as it
stood on `main` that afternoon:

```ts
const site = (label: string, url: string) => link(label, url, { newTab: true });
```

Every check passed, three times. Then PR #73 (outside links) was merged. It
took the `newTab` option out of `link`, because an outside link now opens a
new tab on account of its address. The owner merged `main` into #74 with
"Update branch". Git reported no conflict, and CI failed in 26 seconds:

```
src/seed/towns.ts(34,88): error TS2554: Expected 2 arguments, but got 3.
```

A unit test written for #74 failed behind it: it read `newTab` off each link
node to show the link opened a new tab, and the nodes no longer carry one.

## Why

The two pull requests changed different lines, so there was nothing for Git
to merge by hand. One changed what a function takes; the other added a call
to it. That is a conflict in meaning, and only the compiler and the tests
read meaning. They did, which is the gate working. What it cost was a red
pull request that had been handed over as green.

It could have been seen coming. #73 was open while #74 was written, and the
session's own notes said of it "editor new-tab box removed". The option was
used all the same, because it was what `main` had.

## The rule

- Before building on a helper, look at the open pull requests that touch its
  file: `gh pr list --state open --json number,title,files`. If one changes
  the helper, write to what both sides accept (here, `link(label, url)`: the
  address already decided the tab), or say in the pull request which one
  must go in first.
- A pull request is green for the `main` it was tested on. When `main` moves
  under it, run the gate again before calling it ready; "no conflicts" from
  Git says the text merged and nothing more.
- A test that reads a stored field to prove a behaviour dies with the field.
  Ask the code that decides the behaviour (`isOutsideLink`) where it can.

## Generalisation

Two changes can each be right and still not fit together, and a merge only
finds the disagreements that fall on the same lines. The rest are found by
whatever runs the code, so that has to run after every merge, not only
before the first one.

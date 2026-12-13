<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# An edit script wrote one file and not the other

**Date:** 2026-12-13
**Category:** tooling

## What happened

A spec had grown past 250 lines, so a one-off Python script was to move one
`describe` block out of it into a new spec. The first run stopped on an
assertion before writing anything. The second, retyped in a hurry to find
the block by its text, cut the block out of the old spec and wrote that
file, and ended before the lines that write the new one: they had been
left as a stub. The spec was not yet committed, so `git` held no copy, and
the block was typed again from what an earlier command had printed.

## Why

The script made two writes that only make sense together, and made the
first before it knew it could make the second. Nothing checked that the
moved text had landed anywhere.

## The rule

- A script that moves text between files builds every new content in
  memory first, and writes only after the last assertion has passed.
- Commit, or copy to the scratchpad, a new file before a script rewrites
  it: an untracked file has no earlier version to go back to.
- After a move, count: the lines taken out of one file are in the other.

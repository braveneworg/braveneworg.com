<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A history rewrite changed every commit hash

**Date:** 2026-11-28
**Category:** git-workflow

## What happened

The promo codes were to be taken out of the history with `git filter-repo`
(see
[`working-promo-codes-were-committed.md`](working-promo-codes-were-committed.md)).
Before running it, the owner was told that commits older than the first one
holding a code would keep their hashes, since their contents do not change.

They did not. All 526 commits came out with a new hash, the first one
included.

## Why

GitHub signs the commits it makes: the repository's first commit, made on
the website, and every "Merge pull request" commit, 124 in all. A signature
covers the commit it is on, so a rewritten commit cannot keep it, and
`git filter-repo` drops the signature of every commit it writes. A commit
without its signature is a different commit, and so is every commit after
it. The first commit was signed, so nothing kept its hash.

The claim was reasoned from "the tree is unchanged" and never checked. The
commit map the tool writes (`.git/filter-repo/commit-map`) would have said
so in one line.

## The rule

- Say what a rewrite keeps only after reading its commit map: count the
  lines whose old and new hash are the same.
- A history with signed commits keeps no hash from the first signed commit
  on, and loses every "Verified" mark.
- A hash quoted in a commit message is rewritten to the new one by the
  tool. One quoted anywhere else (a lesson, an issue, a note) is not.

## Checking a rewrite

Fetch the old and the new history into one scratch repository and, for
each line of the commit map, compare the pair: `git diff --name-only <old>
<new>` names only the files that were meant to change, and the author, the
dates and the message are the same. Then scan every object of the new
repository, not only its newest tree, for what was removed, in every
spelling it was ever written in: the e2e test typed one code as
`xx xxx xx`, lower case with spaces, and an exact search missed it.

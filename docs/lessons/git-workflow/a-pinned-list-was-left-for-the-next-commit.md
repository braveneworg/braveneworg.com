<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A pinned list was left for the next commit

**Date:** 2026-11-22
**Category:** git-workflow

## What happened

The invoicing work was to go in as two commits: the views and repositories,
then the emails. Both batches were already written, and both sets of new
files had been added to the list `vitest.config.spec.ts` pins ("the measured
source set"). The first commit was staged by naming its own files:

```
git add src/lib/invoice-view.ts src/lib/repositories/InvoicesRepository.ts …
git commit -F <message>
```

The hook passed and the commit was made. It did not hold
`vitest.config.spec.ts`, which went into the second commit with the emails.
So the first commit added three source files that its own copy of the pinned
list did not name: checked out alone, its unit suite fails.

The hook could not see it. It runs the tests against the working tree, where
the list was complete.

## And the repair met the same hook from the other side

The two commits were not pushed, so they were taken back with
`git reset --soft HEAD~2` and the first was staged again, this time with a
copy of the list that named its three files only. The hook refused it: the
tree still held the email files, which that copy of the list did not name.

A commit that is to pass on its own has to be tested on its own. The rest of
the work was set aside under a tagged stash (`git stash push -u --keep-index
-m <tag>`), the commit was made on a tree that was exactly the commit, and
the stash was applied by its SHA and dropped.

## The rule

- A new file under `src/` and its line in `vitest.config.spec.ts` go into
  the same commit. Before `git commit`, read `git diff --cached --stat`: a
  commit that adds a source file and does not touch that spec is not whole.
- The same holds for every repo-wide list a spec keeps: the styleguide's
  blocks, the routed collections, the lint-staged globs.
- When work for two commits is already in the tree, stage the first, set the
  rest aside under a tagged stash with `--keep-index`, and commit on that.
  A green hook then says the commit passes, not only the tree.
- Better: commit each batch when it is green, before the next is written.

## Generalisation

This is
[`git-rm-staged-files-into-the-next-commit.md`](git-rm-staged-files-into-the-next-commit.md)
mirrored: there the commit held more than was meant, here less. A hook that
tests the working tree proves the end state. Whether a commit stands on its
own is a question about the index, and only a tree equal to the index
answers it.

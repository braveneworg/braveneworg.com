<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# pre-commit refused a merge that staged nothing

**Date:** 2026-11-07
**Category:** git-workflow

## What happened

`main` gained a noindex on `src/app/layout.tsx` (PR #4). `feat/bno-site` had
deleted that file when the layout moved under `src/app/(frontend)/`, and had
already ported the change there. Merging `origin/main` gave a modify/delete
conflict, which was resolved by removing main's two files. The merge result was
then exactly the branch's own tree, and `git commit` failed:

```
🚫 No staged changes to commit.
   Stage your changes before committing.
husky - pre-commit script failed (code 1)
```

The branch could not be brought up to date with `main`, and pre-push requires
that, so the branch could not be pushed. `--no-verify` is not allowed here.

## Why

The hook treated "nothing staged" as "nothing to commit". For an ordinary commit
that holds. For a merge it does not: the commit records a second parent, and git
itself allows it with an unchanged tree. That is the same mistake as
[`pre-push-judged-the-push-by-proxies.md`](../tooling/pre-push-judged-the-push-by-proxies.md):
the staged diff stood in for the fact git already gives, which is `MERGE_HEAD`.

## The rule

- The refusal skips when `MERGE_HEAD` exists. Every other check still runs:
  gitleaks, lint-staged, and the tests when TypeScript is staged.
- `scripts/pre-commit-hook.spec.ts` concludes a `--strategy=ours` merge in a
  fixture repository, checks that the hook allows it, and checks that it still
  runs lint-staged. "Nothing staged" outside a merge is still refused.

## Generalisation

A guard against empty commits has to know what git means by a commit. A merge,
like the first commit of a repository, is a state the guard should allow, not
an anomaly to refuse.

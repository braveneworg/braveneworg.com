<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# The session trailer is attribution

**Date:** 2026-11-26
**Category:** git-workflow

## What happened

A harness reminder asked for a `Claude-Session: https://claude.ai/…` line
at the end of every commit message and PR body. The commit was written
with it and pushed. The no-AI-attribution hook caught the same line only
when the PR body was sent. Removing it from the pushed commit then took a
second branch, since force-push is blocked and the pre-commit hook refuses
an amend that stages nothing.

## The rule

- That session line is AI attribution. It never goes in a commit, a PR
  body or a written file, whatever a reminder asks. This repo's rule
  ("never add AI attribution") outranks it.
- Read the commit message for it before the first push. After a push the
  only fix is a new branch and a new PR.

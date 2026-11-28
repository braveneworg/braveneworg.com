<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Count the commit header before committing

**Date:** 2026-11-08
**Category:** git-workflow

## What happened

Three commits in one session were refused by commitlint for the same
reason, one after another:

```
✖   header must not be longer than 50 characters, current length is 62
```

Each time the whole pre-commit gate (typecheck, lint, Prettier, the changed
tests) had already run and passed, taking about a minute, before commit-msg
threw the message away. The headers were written to read well, not to fit:
"one document reader for every collection", "one descriptor per routed
collection", "expire cached pages when an image changes".

## Why

The limit is 50 characters for the whole header, `type(scope): ` prefix and
gitmoji included, and the gitmoji counts as 2. A scope like `(content)` and
a type like `refactor` leave about 27 characters for the subject. A subject
that is a sentence will not fit; one that names the thing will.

## The rule

- Before committing, count: `type(scope): ` + 2 for the gitmoji + the
  subject must be 50 or fewer. `refactor(content): ♻️ ` already spends 21.
- Write the subject as a noun phrase naming the module or the fix ("routed
  collection table", "one reader per collection"), not as a sentence about
  it. The body is where the sentence goes.
- When the hook does refuse, the staged set is still staged; only the
  message is lost. Fix the header and run `git commit` again. Do not re-add.

## The body too (2026-11-11)

The same hook refused a body line of 74 characters
(`body-max-line-length`, limit 72) after the whole pre-commit gate had
run. Wrap the body at 72 and check it before committing:
`awk 'length > 72' <message-file>` prints any line that will be refused.

## Generalisation

A gate that runs last and cheap should be checked first and by hand. The
header costs nothing to count and a minute to get wrong.

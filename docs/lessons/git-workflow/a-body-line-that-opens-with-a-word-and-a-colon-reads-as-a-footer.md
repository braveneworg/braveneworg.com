<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A body line that opens with a word and a colon reads as a footer

**Date:** 2026-11-21
**Category:** git-workflow

## What happened

A commit body was wrapped at 72 characters, and the wrap fell here:

```
proved it again. LeadForm owns it now, the lead gate's twin in the
browser: the form element posting to its action, the browser-side
check, the alert, the merged field errors, the honeypot, the
```

The header and every line length had been counted, and the commit went
through. commitlint still printed a warning the message had not earned on
purpose:

```
⚠   footer must have leading blank line [footer-leading-blank]
⚠   found 0 problems, 1 warnings
```

## Why

A Conventional Commits footer is a line of the form `token: value`, and the
parser finds one by that shape alone. `browser: the form element…` at the
start of a line is a token and a value, so everything from there down was
read as the commit's footer, in the middle of a paragraph. The rule is a
warning here, so the hook passed. The changelog reads footers for
`BREAKING CHANGE:` and for issue references, so a sentence that happened to
wrap before one of those words would have been published as one.

The message could not be put right afterwards: the pre-commit hook refuses a
commit with nothing staged, so an amend that changes only the message does
not get as far as commit-msg.

## The rule

- After wrapping a body, read the first word of every line. A line that
  opens with one word and a colon (`browser:`, `note:`, `fixes:`) is a
  footer to the parser: move a word up or down so the colon is not the
  second thing on the line.
- Check before committing, with the line-length check. The body starts on
  line 3, and this repository writes no trailers, so
  `tail -n +3 <message-file> | grep -nE '^[A-Za-z-]+: '` should print
  nothing.
- Read the commit-msg output even when it ends in "commitlint passed". A
  warning there is the only sign.

## Generalisation

A format that is parsed by shape gives meaning to text that only happens to
have the shape. Where a line is wrapped is then part of what the message
says, and it is decided by whatever did the wrapping.

## Again (2026-11-23)

The check above was run, and it printed the fault:

```
2:gained: mongodump takes the whole database, and a round trip on a
```

The commit was made all the same, with the warning this lesson describes,
because the check and the `git commit` were sent together and the commit did
not wait for anyone to read the check. The commit was not pushed, so
`git reset --soft HEAD~1` took it back with its files still staged, and it
was made again with the sentence split before the colon.

- The check is a step of its own. Read what it printed, then commit. A
  check whose output nobody reads before the next command is not a check.
- Make its clean result visible: end the check with an `echo` of a line
  that says what silence above it means, so "printed nothing" and "was not
  looked at" cannot be confused.
- An unpushed commit with a bad message is put right with
  `git reset --soft HEAD~1` and a new `git commit`, never with an amend:
  the staged set is kept, and the hooks run on it again.

## A token can start with a digit (2026-11-26)

The check above was run, read, and printed nothing, and commitlint still
warned of a footer. The body had wrapped to

```
2xx: in live mode it sends the event again for up to three days, with
```

`[A-Za-z-]+` does not match `2xx`, but the footer parser does: a token is
any run of characters without a space or a colon. The check is

```
tail -n +3 <message-file> | grep -nE '^[^ :]+: '
```

and it is the one that went into the commit's repair.

## The length check alone is half of it (2026-11-30)

This lesson had been read a few minutes before, with the rest of the
category. The body was then checked with `awk 'length > 72'` only, and the
first words of its lines were read by eye and passed. One of them was

```
screenshots: a phone now gets a menu button in place of the row of
```

and the commit carried the warning. It was not pushed, and
`git reset --soft HEAD~1` with a full stop in place of the colon put it
right.

- The two checks are one step and are run together, every time:
  `awk 'length > 72' <message-file>` and
  `tail -n +3 <message-file> | grep -nE '^[^ :]+: '`, then the `echo`.
  Reading the lines is not the second check: the eye passes a sentence
  that makes sense, and this one did.
- A colon in the middle of a sentence is where the wrap will find it.
  Writing the body with full stops in place of colons leaves the wrap
  nothing to find.

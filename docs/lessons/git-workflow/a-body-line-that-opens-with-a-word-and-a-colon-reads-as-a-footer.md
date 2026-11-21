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

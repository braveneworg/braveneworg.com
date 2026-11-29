<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A posted textarea carries CR LF

**Date:** 2026-11-22
**Category:** validation

## What happened

The quote form's e2e test typed a message of two lines and read the stored
request back from the admin. The message did not match: every line break in
the stored text was `\r\n`.

The unit specs had not seen it. They hand the schema a JavaScript string,
where a line break is `\n`, and the browser-side check reads the textarea's
value, which is `\n` too.

## Why

When a form is submitted, the browser writes each line break of a textarea
as CR LF, whatever the platform. A Server Action that reads `FormData`
receives that form. So one schema was checking two texts: the browser's,
and the same text one character longer per line break. A message at the
character limit in the browser could be refused by the server, and the
admin and the owner's email held a CR at every break.

## The rule

- A schema for a multi-line field turns every line break into one LF before
  it trims or measures:
  `z.string().transform((text) => text.replace(/\r\n?/g, '\n')).pipe(…)`.
  `quoteRequestSchema` does this for its message.
- A spec of such a field parses a value with `\r\n` in it, since that is
  what the action is handed.
- A form's round trip through a real browser is the only test that shows
  what a post carries. Compare a stored multi-line value there once.

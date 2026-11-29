<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# The shape of the codes went public with the repository

**Date:** 2026-11-28
**Category:** git-workflow

## What happened

Before the repository was opened, every working promo code was taken out of
it and out of its history
([`working-promo-codes-were-committed.md`](working-promo-codes-were-committed.md)).
What a code looks like stayed in: the prefixes and what each gives, the
fourteen letters, the length. It was in `src/lib/promo-code.ts`, in the
README, in the admin's field help, and in the browser's bundle, since the
audit form checked the shape before asking the server.

The shape allowed few enough strings that a working code could be found by
trying. That was worked out while the history was being cleaned, and it was
told to the owner only after the repository had been made public, as a
closing question. By then it could not be weighed against the decision it
belonged to.

## Why

The codes were treated as the secret and their format as documentation. A
format is part of a secret when it is small enough to try: knowing it turns
"guess a string" into "guess one of a known few". And a risk found during
the work was kept for the summary. A summary comes after the step.

## The rule

- What a code looks like is the owner's, and no part of the repository: the
  shapes are JSON in `PROMO_CODE_SHAPES`, set where the seed runs and read by
  nothing else (`src/seed/promo-code-shapes.ts`). The site, the admin and the
  browser know a code's outline only (`looksLikePromoCode`: six to 32
  capitals and digits) and ask the database for the rest. Do not put a real
  prefix, alphabet, length or ladder into code, a doc, a spec or the
  workflow: the e2e run has made-up shapes of its own.
- A shape is not a secret that lasts. Every code handed out shows it, so a
  shape needs letters enough that knowing it does not help.
- A risk to a step that cannot be undone (opening a repository, sending an
  email, a production write) is said before the step, when it is found, and
  on its own, never saved for the report that follows.

## Generalisation

When a secret is removed, ask what is left that narrows the search for it:
its format, its length, its checksum, the error that tells a near miss from
a miss. And ask of every finding whether it bears on a decision still open.
If it does, the time to say it is before that decision is acted on.

<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A mirror added ", LLC" to the owner's wording

**Date:** 2026-11-22
**Category:** payload

## What happened

The owner writes copy in the admin, and the seed mirrors it so a re-seed
never undoes it. Three times the owner's own sentence named the business
without ", LLC":

- the accessibility article and its excerpt (mirrored 2026-11-15),
- the About page's heading (2026-11-21),
- the opening of Wake Forest's copy (2026-11-21).

Each time the mirror wrote the sentence into the seed with ", LLC" after the
name, because `scripts/legal-name.spec.ts` fails on a mention in `src/`
without it. Each time the change was listed in the pull request as "my
call, not confirmed", and the pull request was merged.

On 2026-11-22 the owner re-seeded production. The seed wrote its version over
the About heading and the Wake Forest copy, and the live site said something
the owner had not written. The owner took the heading back by hand a minute
later and said: do not add ", LLC" to any text that does not already have it.

## Why

Two rules met and the wrong one won. The legal name rule (2026-11-11) was
given for the copy this repository writes: titles, emails, the footer, the
legal pages. The mirror rule says the seed holds what the owner entered. A
spec enforced the first and nothing enforced the second, so the spec's red
was settled by changing the owner's words until it went green.

A flag in a pull request did not make it a decision. The owner merges fast
and reads the page, not the list of calls; a change to their wording was
found only when it reached the live site.

## The rule

- What the owner wrote in the admin goes into the seed word for word. A
  mirror corrects nothing in it that the owner did not ask to have
  corrected: not the name, not the spelling, not the punctuation.
- When a repo-wide scan refuses the owner's wording, the scan gets a stated
  exception for that sentence (`OWNER_WORDING` in
  `scripts/legal-name.spec.ts`, let through in `src/seed/` only). The words
  do not change to suit the scan.
- A change to the owner's wording is asked about before it is written, in a
  question of its own. Listing it afterwards among the pull request's
  unconfirmed calls is not asking.
- Before mirroring, read each document's `updatedAt` beside the others. A
  run of stamps a second apart is a re-seed, and what differs from the seed
  after it is the owner's edit since.

## Generalisation

A rule enforced by a test is louder than a rule held by convention, and the
loud one wins whether or not it applies. When a check and someone's own
words disagree, the check is the thing with a scope to examine.

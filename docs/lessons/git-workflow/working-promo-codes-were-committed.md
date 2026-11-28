<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Working promo codes were committed

**Date:** 2026-11-28
**Category:** git-workflow

## What happened

The promo codes were launch copy in the seed: `src/seed/promo-codes.ts`
held every code, two files under `docs/` listed them for the owner, and a
spec held the two to each other. A few specs, an e2e test, a lesson and one
pull request's description used real codes as their examples.

The repository was private, so nothing leaked. Then the owner wanted to
open it. Every code took up to half off an invoice for anyone who typed
it, and all of them were readable in more than three hundred commits.
Removing the two docs would have left the same codes in the seed's history,
and a force-push would have left them on every old pull request's page,
which a push cannot rewrite. The history was cleaned into a new repository.

## Why it went wrong

The codes were treated as content, like the copy of a page. A code is a
credential: whoever reads it can spend it. "The repository is private"
was the only thing that kept them safe, and that is a setting, not a
property of the code.

## The rule

- A value that works for whoever holds it (a promo code, a token, a pay
  link) is never written into the repository: not in the seed, a doc, a
  spec, a lesson, a commit message or a pull request.
- The seed reads the owner's code lists from the folder `PROMO_CODES_DIR`
  names, outside the repository. Specs and the e2e run use the made-up
  codes in `e2e/promo-codes/codes.md`, which are seeded only into a
  throwaway database.
- An example in a spec or a doc is made up, even when a real value is at
  hand and would read the same.

## Generalisation

Ask of anything committed: would it matter if the repository were public
tomorrow? If it would, it is a secret, and it belongs where the secrets
are.

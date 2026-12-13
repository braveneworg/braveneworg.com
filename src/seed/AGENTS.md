<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# src/seed/ — The seed and the owner's copy

Read with [`src/AGENTS.md`](../AGENTS.md). Load `docs/lessons/payload/`
before changing the seed.

## How the seed writes

- The seed (`pnpm seed`, data in `src/seed/`) is idempotent: every document is
  matched by slug and updated in place, media by file name (files in
  `src/seed/media/`, uploaded only when missing, never re-uploaded), and every
  write sets `context.disableRevalidate`.
- Copy and prices come only from the owner's business plan (the six price
  settings as tokens). The plan is private and kept outside the repository,
  which is public: never commit it, and never quote a part of it that the
  site does not already show. Ask the owner for what it says. Anything
  the owner has not supplied stays a marked placeholder, and what they have
  entered or uploaded in the admin is mirrored back into the seed so a
  re-seed never undoes it.
- Posts are the one exception: launch copy (`src/seed/posts.ts`), created
  only when their slug is missing and never updated, so the admin owns every
  article from its first publish on and a production re-seed can never
  rewrite or unpublish one. A post is written as a draft until the owner
  publishes it on the live site, and as published from then on, so a new
  database matches the site.
- Promo codes are launch copy too, and no part of the repository, which
  is public: a code that works on the site is a secret. The owner's lists
  are Markdown files in a folder outside it; `scripts/seed.ts` reads the
  folder `PROMO_CODES_DIR` names and `promoCodeSeedsFrom` gives each code
  the ladder of its shape. The shapes (prefix, letters, length, ladder)
  are the owner's too, set as JSON in `PROMO_CODE_SHAPES` where the seed
  runs: the site and the browser know only a code's outline
  (`looksLikePromoCode`), so never write a real shape here either. With
  lists and no shape the seed still runs (owner, 2026-11-30): it makes no
  code and warns of the lists left unread, and must never do so quietly.
  `pnpm generate:promo-codes` draws new codes from the shapes
  (`promo-code-draw.ts`) into that folder as lists of a new version
  (`promo-codes-flat-v2.md`), and the seed reads those in place of the
  older ones (owner, 2026-11-30): only the lists of the folder's newest
  version (`scripts/promo-codes/files.ts`). The script prints no code and
  no shape, and neither may anything added to it. Never
  write a working code into a file, a spec, a commit message or a pull
  request: specs and the e2e run use the made-up codes in
  `e2e/promo-codes/codes.md` and the made-up shapes in the e2e job's
  `env:`, and that folder is never seeded into a database a real site
  reads.
  See `docs/lessons/git-workflow/working-promo-codes-were-committed.md`.
  See `docs/lessons/git-workflow/the-shape-of-the-codes-went-public-with-the-repository.md`.
- A file in `src/seed/media/` is stored as it is only when it is a PNG or a
  JPEG: Payload encodes every WebP upload again, at its own quality. A
  screenshot of flat colour and type goes in as a palette PNG, a picture
  with a photograph in it as a WebP. A new picture of the same thing takes
  a new file name, since a file whose name the database has is never
  uploaded again.
  See `docs/lessons/payload/a-webp-upload-is-not-stored-as-it-was-sent.md`.
- The seed is what CI builds its site from: before pushing a change to it,
  run the e2e specs that walk the sitemap against a site built and seeded
  from the branch.
  See `docs/lessons/testing/a-seed-change-met-a-rule-only-the-built-site-is-held-to.md`.

## Whose copy it is

- The copy is Brave New Org, LLC's, all rights reserved, not MPL (owner,
  2026-11-29; `NOTICE.md`). Every file here opens with a copyright notice but
  the specs and the seed's code, `SEED_MACHINERY` in
  `scripts/license-header.ts`, which carry the MPL's. A new code file joins
  that list and `NOTICE.md`; a new copy file needs neither.

- Two kinds of copy are not in the plan and were written at the owner's
  request for search (2026-11-19), each drawn from the plan and from public
  record: every page's search description (`pages.ts`), and who each package
  is for and its search title (`services.ts`).
- Each town's headline, intro, copy and search title and description
  (`towns.ts`) are the owner's own, written in the admin and mirrored
  2026-11-21; its photographs were chosen for it. `townViolations` holds
  the towns apart: no two share a paragraph, an intro, a search title or a
  description.
- The seed has two kinds of test. What the copy says is the owner's, and
  `seed-data.spec.ts` holds it word for word: a changed sentence is changed
  there too. The rules that hold whatever it says (prices by token, links
  by path, the towns apart, descriptions a result can show, photographs
  credited) are `seedViolations` (`seed-invariants.ts`): its spec breaks
  each rule with a fixture, and `seed-data.spec.ts` holds the seed to all
  of them in one case. A new rule goes there, never in the mirror. A name
  more than one seed file uses (a case study's slug, a screenshot's file
  name) is stated once, in `catalogue.ts`.
- An article's search title and description are the live site's, word for
  word, never shortened in the seed (owner, 2026-11-26). `buildMetadata`
  puts every description on one line, so a line break typed in the admin
  never reaches the page's tag.
- The business is written "Brave New Org, LLC" in copy written here (the
  rule is in `src/components/AGENTS.md`, "Design system"). What the owner
  writes in the admin is mirrored into the seed word for word: never add
  ", LLC" to it (owner rule, 2026-11-22). Their sentences that name the
  business without it are listed in `scripts/legal-name.spec.ts`
  (`OWNER_WORDING`), and a new one joins the list only when the live site
  has it.
  See `docs/lessons/payload/a-mirror-added-llc-to-the-owners-wording.md`.

## Links and towns

- A link from seeded rich text to a page of this site is the page's path
  (`link('…', '/audit')`), never the editor's internal link: `RichText`
  resolves no document to an address (`hrefOf`), so an internal link is
  drawn as a link to "#".
  See `docs/lessons/payload/an-internal-link-in-rich-text-went-nowhere.md`.
- A town page (`/web-design/[town]`) opens with what is the town's own:
  its heading and copy beside a photograph of the town, with one of a
  neighborhood laid over its corner (`town-place.tsx`). A photograph that
  is not the business's own carries its `credit` on the Media document
  (author, licence, the addresses of both, what was changed), and the page
  prints it under the photograph: the licence asks for it. A new town gets
  copy and photographs of its own, never another town's with the name
  swapped.
  See `docs/lessons/tooling/a-burst-of-commons-searches-was-rate-limited.md`.

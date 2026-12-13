<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# src/lib/repositories/ — Content reads and prices

Read with [`src/lib/AGENTS.md`](../AGENTS.md).

## Reading content

- Content is read only through `src/lib/repositories/`. Each repository is
  one descriptor handed to `createDocumentReader` (collection, depth, sort,
  and the tags from `src/lib/cache-tags.ts` of everything one document
  embeds); the reader owns `'use cache'` + `cacheLife('days')`, the
  draft/published switch and the access rule. Globals use
  `createGlobalReader`.
- Routes load a document with `loadDocument(repository, slug)`
  (`src/lib/load-document.ts`), which owns draft mode and the 404 and is
  memoised per request.
- The `afterChange`/`afterDelete` hooks in `src/lib/hooks/revalidate.ts` are
  the only thing that expires the tags.
- A collection with a public page is one entry in `ROUTED_COLLECTIONS`
  (`src/lib/routed-collections.ts`), which gives it its path, its preview and
  its revalidate hooks, plus a tag, a repository and a page.

## Closed collections

- A collection no visitor may read (audit and quote requests, waitlist
  entries, promo codes, invoices, estimates) is read and written through
  `closedStore` (`closed-store.ts`), the content reader's opposite: never
  cached, and every call past the access rules. Its repository names the
  operations the services use and builds each from the store's five
  (`create`, `findById`, `findOne`, `update`, `count`); never call the Local
  API with `overrideAccess: true` in a repository of your own.

## Prices

- The audit, package and Care Plan prices are six number fields on the
  Pricing global (`PRICE_FIELDS` in `src/lib/price-tokens.ts`, built by
  `priceField`). Copy never states one as a number: it holds the field name
  in double braces, a price token (`{{auditPrice}}`), and `priced`
  (`src/lib/repositories/priced.ts`) writes the current price over every
  token in whatever `createDocumentReader` and `createGlobalReader` return,
  drafts included. Both tag their cached reads with `pricing` as well, so a
  saved price expires them.
- The JSON-LD offer is `lowestUsd` of the displayed price, never a second
  number. Seeds write tokens with `priceToken`, and the seed leaves the six
  settings out: they start at `PLAN_PRICES` and are the owner's to change.
- A read of content that bypasses the repositories shows raw tokens.
  `e2e/pricing.spec.ts` holds every sitemap route to it.

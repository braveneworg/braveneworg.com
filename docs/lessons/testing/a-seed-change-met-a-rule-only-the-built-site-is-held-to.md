<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A seed change met a rule only the built site is held to

**Date:** 2026-11-26
**Category:** testing

## What happened

The owner asked for the articles' search titles and descriptions as the live
site has them. The accessibility article's description is stored there with
a line break the owner typed, so the seed took it with the line break. The
unit spec that keeps seeded descriptions on one line was changed first,
watched to fail, and given the one exception. The whole gate was green and
the commit was pushed.

CI failed in the end-to-end job:

```
e2e/search-result.spec.ts:40 › every sitemap route has a title, a
description and a canonical URL of its own
```

That spec reads the `<meta name="description">` of every sitemap route in
the built site and refuses one that holds a line break. The seed is what CI
builds its site from, so a seeded line break is a served one.

## Why

The search for what else held the old values was a search for the old
strings ("Why an accessible website matters", "cut to fit"). A rule is not
keyed on the values it judges: `search-result.spec.ts` names no title and no
article, only `description.includes('\n')`. The unit spec with the same rule
sat in the file being edited, and changing it felt like the whole of the
rule.

The end-to-end suite was not run before the push because the change was
"seed data only". The seed is the input of every route the suite walks.

The live site has had that line break in its meta tag since the article was
published. Nothing saw it there: the suite runs against a seeded site, never
against production, and until now the seed had the description on one line.

## The rule

- A change to `src/seed/` is a change to what the built site serves. Before
  pushing one, run the e2e specs that walk the sitemap, at least
  `e2e/search-result.spec.ts`, against a site built and seeded from the
  branch.
- When a unit spec's rule is given an exception, look for the same rule one
  level up before committing: search `e2e/` for what the rule tests (the
  field, the character, the limit), not for the values that broke it.
- When the owner's stored words and a rule about the served page disagree,
  the place to settle it is where stored becomes served. Here
  `buildMetadata` (`src/lib/seo/metadata.ts`) puts a description on one
  line, so the seed keeps the words as typed and the page serves what a
  search engine should read. The rule on the served page gets no exception.

## Generalisation

Data that a test suite is built from is code as far as that suite is
concerned. And a rule found at one level of the tests is a reason to ask
where else it is held, since the levels were written to catch what the
others cannot see.

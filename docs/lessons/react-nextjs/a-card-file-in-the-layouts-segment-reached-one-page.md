<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A card file in the layout's segment reached one page

**Date:** 2026-11-19
**Category:** react-nextjs

## What happened

The site got a static social card, `src/app/(frontend)/opengraph-image.png`,
in place of a generated `opengraph-image.tsx` in the same folder. I had told
the owner the file would give its card to every page below that had none of
its own, on the strength of one line in Next's docs: file-based metadata
"has the higher priority and will override the `metadata` object". The
comments and the design doc were written to say so.

The built site said otherwise. `/` carried `og:image`; `/services`, `/work`,
`/audit`, `/contact`, `/blog`, `/about`, `/privacy` and `/terms` carried
none. The live site had the same hole with the generated card: nobody had
looked at a list page's tags.

A second fault rode along: the alt text file ended in a newline, and the
`og:image:alt` tag was served with the newline inside its `content`.

## Why

Next adds a card file to the `openGraph` of the segment the file is in
(`mergeStaticMetadata` in
`node_modules/next/dist/lib/metadata/metadata-resolution-primitives.js`),
and only when that segment's own `openGraph` has no `images` property. A
segment below that returns an `openGraph` of its own replaces the parent's
whole: the merge is shallow, so the card goes with the rest. Every page
built by `buildMetadata` returns one, for its title and URL. The docs' line
is about a file against the `metadata` of the same segment; it says nothing
of the segments below.

Next writes the `.alt.txt` file into the tag as it is read, with no trim.
Its loader does not name the file to webpack as a dependency either, so a
local build after a change to the alt text alone served the old text from
webpack's cache on disk.

## The rule

- A page that returns its own `openGraph` and has no `opengraph-image` file
  takes `parent` in `generateMetadata` and hands `parentCard(parent)` to
  `buildMetadata` as `card` (`pageMetadata` does it for a `pages` document).
- A route with its own `opengraph-image` file passes no `card`: an `images`
  property, even the parent's, shuts the route's file out.
- `e2e/social-card.spec.ts` holds every sitemap route to one `og:image` that
  the site serves. A unit test hands the page a parent it made up and cannot
  show what Next resolved.
- `opengraph-image.alt.txt` has no closing newline; `scripts/og-image.spec.ts`
  pins the file's exact content and `.editorconfig` exempts it from the
  final newline. To see a change to it in a local build, build under a new
  cache key (`NEXT_DEPLOYMENT_ID=<anything new> pnpm run build`, and the same
  value for `pnpm start`); a deployment has its own id and reads it fresh.

## Generalisation

A sentence in the docs about precedence says which of two sources wins in
one place; it does not say how far the winner reaches. Before telling anyone
what a metadata change will do, build the site and read the tags of a page
at each depth the claim covers.

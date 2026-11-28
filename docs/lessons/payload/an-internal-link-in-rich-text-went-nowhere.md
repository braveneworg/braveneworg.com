<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# An internal link in rich text went nowhere

**Date:** 2026-11-21
**Category:** payload

## What happened

The owner rewrote the six town pages in the admin. Five of them close with
"Request a website audit", linked with the editor's "Internal link" choice to
the Audit page. The live pages drew each one as:

```html
<a href="#">Request a website audit</a>
```

Nothing failed. The link looked right in the editor and on the page, and it
was found only when the live database was mirrored into the seed and the
dump held a link node with no `url`:

```json
{ "linkType": "internal", "doc": { "relationTo": "pages", "value": "<id>" } }
```

## Why

When the pages were written, `RichText` (`src/components/ui/rich-text.tsx`)
handed Payload's default converters to the Lexical renderer. The default
link converter builds the address of an internal link by calling
`internalDocToHref`, and this site passed none: the document a link names
says nothing of where its page lives, so Payload cannot guess. Without the
function the converter logs an error on the server and writes `#`.

The site has drawn links with a converter of its own since (`hrefOf`, in
the same file, from the outside-links work merged the same day). It says
the same thing in plain sight: an internal link leads to `#`.

Every seeded link is a custom one with a path (`link('…', '/audit')`), so no
spec, no styleguide example and no e2e route had ever rendered an internal
link. The editor offers both kinds side by side.

## The rule

- A link from rich text to a page of this site is the page's path, as a
  custom link. The seed writes it that way (`link`, `src/seed/lexical.ts`),
  and a mirror of the live database turns an internal link into one.
- Until `hrefOf` resolves a document to its address (the routes are in
  `src/lib/routes.ts`; the linked document must be populated for its slug,
  which is a matter of the repository's `depth` and of its cache tags), an
  internal link in the admin is a dead link on the page. Say so when handing
  the owner rich text to edit.
- When mirroring, look at the node types and fields the dump holds, not only
  at its text. A text diff shows the link's words and hides where it goes.

## Two more things the same mirror met

- The editor leaves a non-breaking space where a space is typed beside a
  link or a bold or italic run: 43 in six towns. They are invisible in a
  diff printed to a terminal and they make a string comparison fail. Look
  for characters outside ASCII before matching on the text.
- Copy that long is generated from the dump by a script, never retyped, and
  the result is checked by dumping again: the diff that remains should be
  the changes made on purpose and nothing else.

## Generalisation

A feature of a library that needs something from the application is off, not
absent: the editor still offers it, and what it produces is stored and
rendered as if it worked. Before an editor is handed to someone, each thing
it offers is either wired up or taken away.

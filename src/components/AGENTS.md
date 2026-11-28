<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# src/components/ — Design system and styleguide

Read with [`src/app/AGENTS.md`](../app/AGENTS.md), which holds the component,
form, styling and performance rules for this directory. Load
`docs/lessons/react-nextjs/` before UI or bundling work.

## The boards

- The reference is the "3 · Blueprint" row of the owner's design canvas: a
  phone board at 390, a tablet board at 834 and a fluid desktop board at 1280. `docs/design/blueprint-boards.md` links it, says how to render the
  boards for comparison, and lists the deliberate departures. Match the
  boards; do not reinterpret them. The tokens are in `src/app/globals.css`
  (colours, the pixel-named `--text-*` sizes the boards set outside
  Tailwind's scale, the two fonts); every custom `--text-*` size must also be
  listed in `cn()` (`src/lib/utils.ts`), or tailwind-merge reads it as a
  colour and drops it.
  See `docs/lessons/tooling/tailwind-merge-reads-a-custom-text-size-as-a-colour.md`.
- Phone and desktop layouts switch at `md`; the sticky Call / Get-audit bar
  stays below `lg`. Bands are spaced by their top padding alone; the footer's
  margin closes the page.
- Copy the boards show but the business plan does not support stays an
  owner-editable field, never a hardcoded claim: the service `highlight` tag
  ("Most chosen") is left empty, and the footer `legal` line holds the legal
  name without the boards' "Licensed and insured". The hero
  `imagePlaceholder` holds the frame when a hero has no image.
- The business is written "Brave New Org, LLC" wherever it is named: titles,
  cards, feeds, JSON-LD, emails, the footer, the seed, the docs. The header's
  logo and brand alone stay "Brave New Org". `scripts/legal-name.spec.ts`
  fails on a mention in `src/` without it; the sender name in `EMAIL_FROM` is
  the one stated exception (README decisions log). The rule is for copy
  written here; what the owner writes in the admin is mirrored word for word
  (`src/seed/AGENTS.md`).

## Colour

- Orange has two jobs and no other (owner's picks, 2026-11-19, rows 3e · 1
  and 3e · 2). The audit button: `Button` draws every link to the audit
  page as its `audit` variant, navy text on the orange, whatever variant it
  was given, and the audit form's two buttons name it. The marks: the
  letterhead rule, the eyebrows, the icons, the package glyphs, the first
  step's rule. Links, every other button, prices and focus outlines stay
  the accent blue.
- Each orange token in `globals.css` names the ground it passes on; never set
  white text on orange (2.8:1), and text on a navy band is `orange-light`,
  since the band's glow lightens the ground. `e2e/eyebrow-contrast.spec.ts`
  measures it on every sitemap route.
  See `docs/lessons/testing/axe-passed-orange-text-on-a-lit-band.md`.

## Links

- A heading that is a link is drawn by `HeadingLink`
  (`src/components/ui/heading-link.tsx`), never by a bare `Link`: the accent
  blue, underlined only under the pointer, closed by an arrow that stays
  beside the last word. `RichText` does the same for a heading an editor
  links. `e2e/heading-links.spec.ts` holds every sitemap route to it, on a
  phone.
  See `docs/lessons/react-nextjs/an-icon-after-a-heading-wrapped-onto-a-line-of-its-own.md`.
- An outside link, a link to a web address on another site, always opens in
  a new tab and ends in one up-right arrow, and no other link opens a new
  tab (owner rule, 2026-11-21). `isOutsideLink` (`src/lib/outside-link.ts`)
  is the one place that decides, from the address and
  `NEXT_PUBLIC_SERVER_URL`: a site path, an anchor, `tel:`, `mailto:` and a
  full address that names this site, with or without `www`, are inside.
- Every link whose address an owner enters as an address (a link field, a
  website field, rich text) is drawn by `AnyLink`
  (`src/components/ui/any-link.tsx`) or by a primitive built on it
  (`Button`, `HeadingLink`, `LiveSiteLink`, `RichText`), never by a bare
  `<a>` or `Link`, and no link states a `target` of its own. A link whose
  scheme or path is fixed in code (`PhoneLink`, a `mailto:`, a town's page)
  cannot leave the site and stays a plain one.
- The arrow's box draws the "Opens in a new tab" bubble from CSS
  (`outside-tip`, `globals.css`) under a pointer that can hover and on
  keyboard focus; the link's hidden words say it to a screen reader and the
  box is `aria-hidden`, so it is heard once. `OutsideLinkTips`, mounted once
  by the layout, hides the open bubble on Escape and turns one that would
  leave the screen.
- `rel` is `noopener` alone, with `nofollow` on the live site link only; the
  referrer is sent, which is why `react/jsx-no-target-blank` allows it. The
  rich text link drawer has no "Open in new tab" box (`richTextLinkFields`),
  and a `newTab` stored before is not read. Orange is not used here.
  `e2e/outside-links.spec.ts` holds every sitemap route to it.

## Blocks

- The quote band (`quoteBand`, `quote-band.tsx`) stands flush under the
  packages on the home page and on Services: the hero's navy, glow and
  rings, straight edges, no heading. On Services the route draws the
  add-ons after the packages; a quote band straight after the packages
  keeps its place and the add-ons follow it (`addOnsAt`). Its block holds
  the owner's sentence alone, in an editor that offers bold and nothing
  else.
- The white "Request a quote" button, the outlined Call button behind its
  `orange-light` handset and "or email us at" are fixed in code, and the
  phone and the public email are read from Site settings when the band is
  drawn (`SiteQuoteBand`). A block that needs a global takes it the same
  way: an async wrapper in `render-blocks`, and a plain component for the
  styleguide and the spec. The band is not on the boards
  (`docs/design/blueprint-boards.md`). The quote page is in neither the
  header nor the footer; the band is the way to it.
- Every block and every primitive has an example and a spec. Block examples
  live in `src/components/blocks/<name>.example.ts`, shared by the spec and
  `/styleguide` (development only, a 404 in production). Adding a block means
  a Payload config, a component, an example, a spec and a `render-blocks`
  case.

<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# The Blueprint boards

The site's look is the "3 · Blueprint" row of the owner's design canvas,
<https://claude.ai/artifact/TqoBzipYxLVX1iRvi6MPFT>: navy ink on white, an
accent blue for what can be pressed, an orange for the audit button and the
marks, Manrope for headings and IBM Plex Sans for text. The canvas holds
eight directions; the other seven were rejected.

| Board             | File in the canvas                 | What it is                                                     |
| ----------------- | ---------------------------------- | -------------------------------------------------------------- |
| 3 · mobile, 390   | `project/Blueprint.dc.html`        | The home page on a phone, with the bottom Call / Get-audit bar |
| 3 · tablet, 834   | `project/BlueprintTablet.dc.html`  | The desktop board rendered at 834px (it imports the next one)  |
| 3 · desktop, 1280 | `project/BlueprintDesktop.dc.html` | The home page as a fluid page, drawn at 1280px                 |

The boards' inline styles are the spec: every size, weight, colour and
spacing in `src/app/globals.css` and the components comes from them. To
compare a change against them, strip the canvas runtime from the two files
(drop the `support.js` script, the `<x-dc>` and `<helmet>` wrappers and the
`text/x-dc` script, resolve `{{accent}}` to `#1D5FD6`, point the logo at
`public/imgs/bno.svg` and the screenshot assets at local files) and screenshot
the result at 390, 834 and 1280 beside the site.

## The social card

`src/app/(frontend)/opengraph-image.png` is a screenshot of the home page
at 1200 × 630: the header and the hero with its glow, rings, wedge and
phone. The first was the owner's own capture of the live site (2026-11-26).
This one was taken on 2026-11-30, when the phone's screenshot of ncpsweb.com
changed, from the site built and seeded from the repository and framed as
the owner's was: a window of 1400 × 735, the whole hero in view, scaled down
to the card's size. It has no source in the repository; a new one replaces
the file, and the card is taken again whenever the home hero changes, the
phone's screenshot included. Next reads the file by its name;
its alt text is `opengraph-image.alt.txt` beside it, with no closing
newline. A service, a case study, a town and a post each draw a card of
their own; every other page shows this one, carried on by `parentCard`
(`src/lib/seo/metadata.ts`), and `e2e/social-card.spec.ts` holds every
sitemap route to a card. `scripts/og-image.spec.ts` holds the file to its
size and to 300 kB: a screenshot is cut to a 256-colour palette with
`sharp` (`.png({ palette: true, colours: 256, effort: 10 })`) to get there.

## What row 3 is made of (2026-11-08)

Row 3 was rebuilt from the one-idea boards of rows 3b, 3c and 3d, which stay
on the canvas as the record of what was offered. The owner chose:

| Pick    | Board                        | On the site                                                                 |
| ------- | ---------------------------- | --------------------------------------------------------------------------- |
| 3b · B  | Stat strip with icons        | `stat-row.tsx`: each outcome on a hairline, its icon in the darker orange   |
| 3b · C  | Service glyphs               | `packages-grid.tsx`, `towns-served.tsx`, `cta-banner.tsx`: `BlockIcon`      |
| 3b · E  | Paper bands                  | `--color-paper`; `Section surface="paper"`; the case-study and footer bands |
| —       | Hero background              | `band-glow`: an accent glow low behind the phone over navy darkening below  |
| 3c · 2  | Angled hero edge             | `band-wedge`: a white wedge; the landing phone overlaps it (`md:-mb-20`)    |
| 3c · 6  | How-it-works strip           | `process-steps.tsx`, seeded between the packages and the case study         |
| 3c · 7  | Case study band              | `case-study-teaser.tsx`: paper band, the phone lifted over its top edge     |
| 3c · 9  | Footer leads with the number | `site-footer.tsx`: the number at 28px, 44px from md up                      |
| 3c · 10 | Letterhead rule, light close | 3px orange `border-t` on the header; the footer on paper under a hairline   |
| 3d · 4  | Signal rings                 | `band-rings`: faint concentric rings centred where the phone stands         |

The three band utilities are `@utility` rules in `globals.css`, so a spec can
assert them by name. Icons are chosen per document in the admin from the set
in `src/lib/fields/icon.ts` and drawn by `src/components/ui/block-icon.tsx`;
a package with no icon falls back to its number.

## The orange (2026-11-19)

Row 3e offered six ways to warm the page. The owner chose two and asked for
every orange change in both:

| Pick   | Board                     | On the site                                                                                                                                                                                                                   |
| ------ | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3e · 1 | Orange for the audit only | `button.tsx`: every link to the audit page is the `audit` button, navy text on the orange, in the header, the hero, the accent band and the phone's action bar; the audit form's two too                                      |
| 3e · 2 | Orange accents throughout | The letterhead rule, both eyebrows, the stat icons, the package glyphs on a pale orange square, the Care Plan wrench, the first step's rule, the town pins, the footer's handset, the handset on the action bar's Call button |

Links, every other button (Call, See our work, Send), the prices, the nav
glow and the focus outlines stay the accent blue. Off the home page the same
rule holds: a mark is orange (the 404 eyebrow, the rule on the social
cards), a control is not.

The tokens are in `globals.css`, each with the ground it passes WCAG AA on:
`orange` `#F97316` as a rule on navy and as a fill under navy text,
`orange-deep` `#C2410C` on white, paper and tint, `orange-soft` `#FFEDD5`
behind a package glyph, and `orange-light` `#FCA04C` for the button under
the pointer and for text on a navy band.

## Where the site departs from the boards, and why

- **The hero eyebrow is a lighter orange than board 3e · 2 draws.** The
  board sets it in `#F97316`, which is 5.5:1 on flat navy. The site's band
  is not flat: the glow, the rings and the headline's spotlight lighten the
  ground behind the text, most on a phone, where that orange measured 3.7:1.
  `orange-light` measures 5.1:1 at the same pixel.
  `e2e/eyebrow-contrast.spec.ts` holds every sitemap route to 4.5:1.
- **A focused audit button on a dark band is outlined in white.** The
  boards draw no focus state. The accent outline is lost on navy and on the
  accent band, so the header, the hero and the band hand the button the
  white one.

- **"Request a website audit", not "Get a free website audit".** There are no
  free audits; every audit is $250 (README decisions log).
- **"Brave New Org, LLC", not "Brave New Org LLC · Licensed and insured".**
  The owner's wording (2026-11-11): the name carries ", LLC" everywhere but
  the header's logo and brand, which stay "Brave New Org" as the boards draw
  them. The plan still lists the insurance line as pending; the footer
  global's `legal` field carries it when it is true.
- **No "Most chosen" tag.** The plan does not say which package is most
  chosen; a service's `highlight` field shows the tag once the owner sets it.
- **No "Call or text." after the footer's number.** Texting is not in the
  plan; the footer global's `contactNote` field carries it once it is true.
- **The eyebrow reads "Serving the Triangle, surrounding communities, and
  beyond".** The owner's wording (2026-11-08); the boards stop at "the
  Triangle". The location before it, "Wake Forest, NC", links to the town's
  Google Maps search, as does every other mention of the town (the "found in
  Google Maps" stat, the footer) and the business's `hasMap` in the JSON-LD.
  The address lives in the site-settings `mapsUrl`, the hero's `location`
  link and the stat's `href`.
- **A menu button on a phone.** The phone board has only the logo and a Call
  button; the icon-only menu keeps the other pages reachable. It lists the
  pages alone, closed by the header's hairline and a shadow that falls
  downward only; the audit CTA on a phone is the sticky bar's Get audit.
- **A handset on the action bar's Call button.** Owner addition
  (2026-11-29): the phone board's bar has the word alone. The handset
  stands to the left of "Call" in `orange-deep`, the mark's orange on
  white; the button keeps its white fill and navy text, and Get audit has
  no icon.
- **Footer links on a phone.** The phone board's footer is two lines; the
  company links and the email stay so Privacy and Terms are reachable from a
  phone.
- **Package summaries are the plan's full lines.** The phone board shortens
  them; one summary field serves every width, with the timeline closing it on
  a phone as the board does.
- **The phone number is the 555 placeholder**, not the board's real number,
  until the owner supplies it in the admin.
- **A soft spotlight behind the hero headline.** The owner asked for a
  subtle white radial glow (2026-11-07). On the home page it is centred on
  the headline and lede and fades out across the band; on every other page
  a smaller, fixed oval sits just behind the headline. It sits over the
  accent glow and the rings.
- **A hairline under the header, and the frosted strip below it.** Owner
  additions (2026-11-07, 2026-11-08) the boards do not draw.
- **A ring glow under the nav.** Owner addition (2026-11-08): the hero's
  accent glow and signal rings in miniature (`nav-glow` in `globals.css`,
  rings 10px apart against the hero's 44px) behind the current page's link,
  in the phone menu too. From `md` up one element slides under the pointer or
  keyboard focus and back to the current page when they leave
  (`main-nav.tsx`); on a page outside the nav it fades in and out instead.
  The boards' nav has no hover or current-page state.
- **The same ring glow behind the logo mark.** Owner addition (2026-11-08,
  moved from behind the words to the mark 2026-11-10): on the home page the
  glow rests centred behind the round mark in the header. While the nav has
  a Home link (2026-11-21, below) that is so on a phone only, where the nav
  is behind the menu button: from `md` up the Home link holds the glow and
  the mark is dark at rest. A nav without a Home link leaves the mark lit at
  every width. On every page, at every width, the glow fades in behind the
  mark while the pointer or keyboard focus is on the logo link
  (`brand-link.tsx`). The words stay clear of it.
- **Home is the first nav item.** Owner decision (2026-11-21), in the
  header nav and the phone menu. The logo links home as before, and not
  every visitor looks for the way home there. The link is the current page
  on the home page alone (`isActivePath`), where it takes the ring glow
  like any other item. That makes six items, the most the Header global
  holds; the header stays on one row at 1280, with 95px to spare. From 768
  to 799 the items stand 24px apart, not the boards' 28px: at 768 the six
  were 6px too wide to share a row with the logo, and the header stood
  three rows tall. The tablet board, at 834, keeps its 28px.
- **A larger logo mark.** Owner request (2026-11-10): the boards draw the
  mark at 36px on a phone and 44px from md, where the shield's letters are
  about 5px. The vector mark (`public/imgs/bno.svg`) is 48px and 60px
  instead, pulled into the row with negative margins so the header keeps the
  boards' height and the mark stands a little proud of the row.
- **A heading that is a link is blue and ends in an arrow.** Owner rule
  (2026-11-15), for every page: the package titles, the case study titles on
  Work, the article titles on Blog and a heading an editor links in rich
  text. The boards draw the package titles in ink, with no sign that they
  go anywhere. The link is the accent (5.7:1 on white, 5.3:1 on the paper
  band; the deeper accent under the pointer), underlined only under the
  pointer, and closed by an arrow that stays beside the heading's last word
  (`heading-link.tsx`).
- **An outside link ends in an up-right arrow and says where it opens.**
  Owner rule (2026-11-21). The boards draw a link that leaves the site like
  one that stays. Every link to another site, in the copy, a button, a
  heading, the nav, the footer or a photograph's credit, opens in a new tab
  and ends in one up-right arrow. Under a pointer, after a short wait, and
  on keyboard focus at once, a bubble over the arrow reads "Opens in a new
  tab": white, navy text at 13px, a hairline, the lifted shadow, its right
  edge on the arrow. A screen reader hears the same after the link's words.
  A heading that is an outside link takes this arrow in place of the right
  one, and a touch screen shows the arrow alone. The bubble is not orange:
  orange has two jobs (`any-link.tsx`, `outside-tip` in `globals.css`).
- **Inner-page heroes end on the angled edge too**, at 72px from md up where
  the landing hero's wedge is 110px; the boards draw the home page only.
- **The About headshot overlaps the hero.** Owner request (2026-11-08): the
  profile block straight after the hero lifts its photo over the band's edge,
  as the phone is on the home page, and the band starts and ends sooner for
  it. The pairing follows from the layout order alone. A third of the About
  phone hangs past the band's edge, as on any other inner page (since
  2026-11-15; it was 24px before), and the profile text keeps clear of it:
  under the hang from md, and from xl, where there is room, between the
  photo and the phone.
- **An inner-page phone hangs a third past the hero's edge.** Owner request
  (2026-11-10), made of the Services page: a hero off the home page that
  shows a phone no longer holds the whole 560px frame inside the band. The
  band ends 128px above the frame's foot, and with the angled edge about 58px
  deep under the frame, about a third of it stands on the white. With the
  live site link under the frame the column hangs 36px further, so the
  frame crosses the edge at the same place.
- **The page's content starts above the fold.** Owner request (2026-11-15),
  made of the Services page, whose "Packages" heading stood at 893px on a
  1280 × 720 laptop: the phone keeps its hang, and the white the band used to
  leave under itself for it (224px with the case study link) is closed. From
  `md` up the block after the band starts straight under it, its heading to
  the left of the hanging phone and its content below the phone's foot; the
  paper band closes up to 24px of white and 40px of padding there. A band
  with a phone also starts 40px under the header, not 56px. The hero marks
  its band `data-hang` and a section takes `beside-hang` (`globals.css`), so
  the pairing follows from the layout order alone, as the About one does. A
  block that is not a section (a stat row, a banner) still gets the white.
  On a phone a case study's screenshot is its first screen. The home page is
  the exception and keeps the boards' landing hero. `e2e/fold.spec.ts` holds
  every other route to it on a laptop and on a tablet held upright.
- **Off the home page the phone stands beside the text on a tablet.** Owner
  decision (2026-11-15): the boards' tablet is the home page, where the phone
  wraps under the 460px text column below `lg`. On any other page the text
  column starts from 300px, so the phone stands beside it from `md` up and
  the block below can stand beside the hang there too; with the phone under
  the text, an upright tablet showed nothing but the hero. Between `md` and
  `lg` the headline beside the phone is 44px, not 56px, so a one-word
  headline ("mkelley33.com") fits the narrower column.
- **A headline with no phone beside it runs wider.** The boards set the
  headline to 15ch beside the phone. On a band with no phone it runs to 24ch
  (2026-11-15), so a town page's sentence takes two lines, not four, and its
  packages start above the fold.
- **A case study's page has the same hero.** Owner request (2026-11-15): the
  page renders the `Hero` block from the case study's own fields, so its
  band carries the glow, the rings, the headline spotlight and the angled
  edge, and the frame hangs past the edge as it does on Services. The
  screenshot is the subject there, so the phone shows below `md` too
  (`phoneAtEveryWidth`), under the text, and hangs as far: the band ends
  128px above the frame's foot at every width.
- **Links around the phone screenshot.** Owner request (2026-11-10): the
  boards draw the phone alone. The hero links the case study above the
  frame and names the pictured site below it with the live site link
  ("ncpsweb.com ↗", a new tab). That order is the owner's (2026-12-04);
  until then the live site link stood above the frame and the case study
  link below it, as the white button. Above the frame the case study link
  is a white link ("Read the case study →"), underlined only under the
  pointer and closed by the arrow icon (owner request, 2026-12-04): it is
  always inside the navy band. The live site link stands under the frame's
  foot, on the white the phone hangs into, so it is the accent blue there,
  not white. In the case-study band, where the phone is lifted over the
  edge, the live site link stands after the button in the text column
  instead. Both hero links are in the frame's column, so they take room,
  and they hide with the frame below `md`. Each is 24px tall with 12px
  between it and the frame, so the band starts 40px under the header with
  the case study link as without it. The
  hero's `imageWebsite` and `imageCaseStudy` fields carry the two links; an
  empty field or an unpublished case study shows nothing. Since 2026-11-14
  every seeded hero that shows a phone carries both (owner rule): Home,
  Services and About. A case study's own page shows the live site link
  alone, below the frame as in every hero.
- **The Work page lists case studies in browser windows.** Owner request
  (2026-11-15); the boards draw the home page only. Each case study is a row
  between hairlines: the site on a desktop in a browser window
  (`browser-frame.tsx`: a paper window bar with three dots, hairlined, with
  the lifted phone's shadow), beside the heading, the summary, the case study
  link and the live site link behind a globe. The window stands over the text
  on a phone, takes five parts in eleven of the row from `md` and six from
  `lg`. The screenshot is the case study's `desktopImage`; without one the
  window holds a "Desktop screenshot" slot. The window opens the case study
  under the pointer and is skipped by the keyboard and by a screen reader,
  which meet the heading's link instead.
- **Links on the Work page's list are blue and underlined.** Owner rule
  (2026-11-15): every link there, the case study headings included, is the
  accent with an underline at rest and loses the underline under the pointer
  (`LINK` in `case-study-list.tsx`). Elsewhere a text link is still the ink
  on a pale underline, as the boards' footer draws it.
- **"Flexible prices. No surprises. Financing available."** The boards'
  packages heading is "Fixed prices. No surprises." The owner changed the
  offer (2026-11-10): each project is scoped from its published starting
  price, the payment schedule is agreed in the proposal, and instalments are
  available. The business plan's "Services and pricing" section says so.
- **The towns stand above the packages on the home page.** The boards close
  the page with them, after the reviews. The owner moved them up
  (2026-11-21): straight under the stat strip, on the white, above the
  packages' paper band and not inside it. The order is the home layout in
  `src/seed/pages.ts`; the block itself is unchanged.
- **A quote band under the packages.** The boards draw none. Owner decision
  (2026-11-22): on the home page and on Services, a navy band stands flush
  under the packages' paper band, with no white between them, for a visitor
  none of the packages fits (`quote-band.tsx`). On Services the add-ons
  follow the band, so it is flush under the packages there too. It is made of the boards' own
  parts: the hero's navy with `band-glow` and `band-rings`, the rings centred
  at the right as in the hero. Its edges are straight: no wedge, no
  spotlight and no heading. The owner's sentence leads it, at a readable
  measure, then the "Request a quote" button in the action bar's Call
  colours, white with navy text, the outlined Call button, and "or email us
  at" with the public email. On a phone the two buttons are stacked at full
  width with the email under them; from `md` up the three share a row. The
  Call button leads with an orange handset, a mark, so orange keeps its two
  jobs: the owner chose it over a solid orange button. The handset is
  `orange-light`, the orange that reads on a navy band. The quote page
  itself (`/quote`) is the contact page's shape: a hero that is its name
  alone, then the form, whose "Send request" button is the accent blue.
- **A consent banner for analytics.** The boards have none. The owner chose
  opt-in consent for Google Analytics (2026-11-16), so a first visit is asked
  once: a white strip on top of the Call / Get-audit bar below `lg`, a card in
  the lower left corner from `lg` up, in the boards' tokens (the hairline, the
  ink and muted text, the two 44px buttons side by side). Both answers are
  the same size. It shows only while a measurement ID is set and the visitor
  has not answered (`consent-banner.tsx`). The footer's company links gain
  "Cookie settings", which opens it again.
- **A band of the town's own on each town page.** The boards draw one home
  page and no town page. Six pages that differed by the town's name alone
  read to a search engine as one page six times, so the owner asked for copy
  and photographs of each town (2026-11-19). The band stands straight after
  the hero (`town-place.tsx`), in the boards' tokens: the town's heading and
  copy beside its photograph, and a neighborhood's photograph laid over the
  lower right corner in the white frame and lifted shadow of the case-study
  band's phone. Each photograph is captioned with the place and, as its
  licence asks, its author and licence.

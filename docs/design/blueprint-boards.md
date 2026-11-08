# The Blueprint boards

The site's look is the "3 · Blueprint" row of the owner's design canvas,
<https://claude.ai/artifact/TqoBzipYxLVX1iRvi6MPFT>: navy ink on white, one
accent blue, Manrope for headings and IBM Plex Sans for text. The canvas holds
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
`public/imgs/bno.png`) and screenshot the result at 390, 834 and 1280 beside
the site.

## Where the site departs from the boards, and why

- **"Request a website audit", not "Get a free website audit".** The owner
  prices a requested audit at $250 (README decisions log).
- **"Brave New Org", not "Brave New Org LLC · Licensed and insured".** The
  plan lists the LLC and insurance line as pending; the footer global's
  `legal` field carries it when it is true.
- **No "Most chosen" tag.** The plan does not say which package is most
  chosen; a service's `highlight` field shows the tag once the owner sets it.
- **A menu button on a phone.** The phone board has only the logo and a Call
  button; the icon-only menu keeps the other pages reachable. It lists the
  pages alone, closed by the header's hairline and a shadow that falls
  downward only; the audit CTA on a phone is the sticky bar's Get audit.
- **Footer links on a phone.** The phone board's footer is two lines; the
  company links and the phone and email stay so Privacy and Terms are
  reachable from a phone.
- **Package summaries are the plan's full lines.** The phone board shortens
  them; one summary field serves every width, with the timeline closing it on
  a phone as the board does.
- **The phone number is the 555 placeholder**, not the board's
  `(919) 000-0000`, until the owner supplies the real one.
- **A soft spotlight behind the hero headline.** The owner asked for a
  subtle white radial glow (2026-11-07). On the home page it is centred on
  the headline and lede and fades out across the band; on every other page
  a smaller, fixed oval sits just behind the headline. The boards' hero is
  flat navy.
- **A hairline under the header.** The owner asked for a 1px rule between
  the header and the hero (2026-11-07), in the on-navy outline colour the
  boards use for the phone button and the frame. The boards run header and
  hero together.
- **A frosted strip under the hairline.** The owner asked for a 1rem band
  below the hairline that content scrolling behind the header shows through,
  blurred and faintly tinted navy (2026-11-08), as a hint that the page
  continues above. It is pure CSS and present at every width and scroll
  position; over the navy hero it is invisible. The boards have no such band.

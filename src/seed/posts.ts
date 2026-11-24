import type { RequiredDataFromCollectionSlug } from 'payload';

import { priceToken } from '@/lib/price-tokens';

import { bold, bulletList, code, heading, link, paragraph, richText } from './lexical';
import { idsFor, type SeedIds } from './refs';

export type PostSeed = RequiredDataFromCollectionSlug<'posts'>;

const FOR_OWNERS = 'for-owners';

/** Who both articles are by (owner, 2026-11-23). The admin's field takes any other name for a later one. */
const OWNER = 'Michaux Kelley';

/** The first article: what the owner approved on 2026-11-11 and published on the live site, unchanged, on 2026-11-15. */
const phonePost = (categories: SeedIds): PostSeed => ({
  title: 'Why your website loses customers on a phone',
  slug: 'why-your-website-loses-customers-on-a-phone',
  excerpt:
    'Most of your customers find you on a phone. Five ways a website turns them away before they call, and a ten-second check for each.',
  author: OWNER,
  // Noon UTC so the date reads as the 11th in Wake Forest's time zone.
  publishedAt: '2026-11-11T12:00:00.000Z',
  categories: idsFor(categories, 'categories', [FOR_OWNERS]),
  // The headline with the business name after it is 64 characters, and a
  // search result shows about 60. The page keeps the headline.
  meta: { title: 'Why websites lose customers on a phone' },
  _status: 'published',
  content: richText(
    paragraph(
      'Most of your customers see your website on a phone, in the few seconds between finding you on Google and deciding whether to call. We test every site we build the way a customer meets it: on a real phone, with wifi off and the phone’s accessibility settings on. Most Triangle business sites were only ever checked on a laptop, and they lose customers in those seconds without anyone noticing.'
    ),
    paragraph('Here are the five ways it happens, and a ten-second check for each.'),

    heading('h2', '1. It takes more than three seconds to load'),
    paragraph(
      'A homeowner with a leaking roof at 9pm taps your listing, watches a blank screen, and taps the next one.'
    ),
    paragraph(
      'You never see the people who left. Every slow second sends more of them to the competitor who answered faster.'
    ),
    paragraph(bold('Check:'), ' turn off wifi, open your site on your phone, and count.'),

    heading('h2', '2. Your phone number isn’t a button'),
    paragraph(
      'A parent booking a cleaning between school runs sees your number, but tapping it does nothing. They would have to memorize it, switch apps and dial.'
    ),
    paragraph('Most won’t. A call that takes three taps is a call you don’t get.'),
    paragraph(bold('Check:'), ' tap the number on your site. If the dialer doesn’t open, it’s just text.'),

    heading('h2', '3. There’s nothing to do above the fold'),
    paragraph(
      'Someone comparing two chiropractors opens your site and sees a logo, a photo and a welcome. There’s no "Call" or "Request a quote" until they scroll.'
    ),
    paragraph('A visit with nothing to tap ends as a look, not a lead.'),
    paragraph(bold('Check:'), ' load your site and don’t scroll. What can you do from that screen?'),

    heading('h2', '4. The form fails or asks for too much'),
    paragraph(
      'Someone wants a quote from your landscaping company and meets ten fields, a dropdown that won’t open on a phone, and no sign that anything was sent.'
    ),
    paragraph('Half-finished forms are the leads you came closest to and never heard about.'),
    paragraph(
      bold('Check:'),
      ' fill in your own form on your phone. See whether the message arrives, and how long it took you.'
    ),

    heading('h2', '5. The text is too small to read without zooming'),
    paragraph(
      'A retiree looking for a CPA pinches to zoom, loses her place and gives up. So does anyone reading in sunlight.'
    ),
    paragraph(
      'Small text turns away older customers, anyone whose eyesight isn’t perfect, and anyone in a hurry. That is often the customer with the most to spend.'
    ),
    paragraph(
      bold('Check:'),
      ' turn on your phone’s larger text setting, then reload your site. Does it still make sense, or does it fall apart?'
    ),

    heading('h2', 'The ten-second version'),
    paragraph(
      'Open your site on your phone, on cellular, and don’t scroll. If it took more than three seconds, you can’t tap the number, and nothing asks you to call, your site is losing customers today.'
    ),

    heading('h2', 'Or let us look'),
    paragraph(
      `If you’d rather have someone else do the checking, we record a ${priceToken('auditPrice')} website audit: a five-minute recorded review of your site covering speed, mobile experience, accessibility and local search, with one clear fix list, within two business days.`
    ),
    paragraph(link('Request a website audit', '/audit'))
  ),
});

/**
 * The second article, the owner's own: written and published in the admin on
 * 2026-11-15 and mirrored here from the live site, with no category, their
 * search title and description, and its cited sources as outside links. The
 * excerpt and the second paragraph name the business without ", LLC", as the
 * owner wrote them: the seed adds none to wording that is the owner's own
 * (2026-11-22; `scripts/legal-name.spec.ts`).
 */
const ACCESSIBILITY_POST: PostSeed = {
  title: 'An Accessible Website Is One More Customers Can Use',
  slug: 'an-accessible-website-is-one-more-customers-can-use',
  excerpt:
    "Most business owners hear \"accessibility\" and think of a legal checkbox. We think of a phone that rings more often.\nAn accessible website works for people who can't see the screen, can't use a mouse, or can't hear a video. It also works for anyone with their hands full and the sun in their eyes. At Brave New Org we build our own site, braveneworg.com, to WCAG 2.2 AA, the current international standard. We do it because it's good engineering, and because turning customers away at the door is bad business. Here's the case for doing the same with yours.",
  author: OWNER,
  // Noon UTC, as the owner dated it, so the date reads as the 15th in Wake Forest's time zone.
  publishedAt: '2026-11-15T12:00:00.000Z',
  categories: [],
  // The owner's SEO title, cut to fit a search result with the business name
  // after it (72 characters before, 54 now), and their description on one
  // line: the line break in it went into the meta tag as it was.
  meta: {
    title: 'Why an accessible website matters',
    description:
      'Many businesses hear "accessibility" and think of a legal checkbox. An accessible website helps people see the screen, use a mouse, or hear a video.',
  },
  _status: 'published',
  content: richText(
    paragraph(
      'Most business owners hear "accessibility" and think of a legal checkbox. We think of a phone that rings more often.'
    ),
    paragraph(
      "An accessible website works for people who can't see the screen, can't use a mouse, or can't hear a video. It also works for anyone with their hands full and the sun in their eyes. At Brave New Org we build our own site, braveneworg.com, to WCAG 2.2 AA, the current international standard. We do it because it's good engineering, and because turning customers away at the door is bad business. Here's the case for doing the same with yours."
    ),

    heading('h2', "The customers you can't see leaving"),
    paragraph(
      'About ',
      link(
        '1 in 4 U.S. adults',
        'https://www.cdc.gov/ncbddd/disabilityandhealth/features/kf-adult-prevalence-disabilities.html'
      ),
      " reports having a disability. Among people 65 and older, it's about 2 in 5. If you run a plumbing, roofing, or renovation business in the Triangle, those are your customers, and often the ones who need help most urgently."
    ),
    paragraph(
      'Now look at what they find online. WebAIM tests the top one million home pages every year. In 2026, ',
      link('95.9% had detectable accessibility failures', 'https://webaim.org/projects/million/'),
      ', averaging 56 errors per page. The most common problems are basic: text too faint to read (84% of pages), images with no description (53%), and form fields with no label (51%).'
    ),
    paragraph(
      "A visitor who can't read your phone number or get through your contact form doesn't complain. They leave and call the next company on the list. You never find out it happened."
    ),

    heading('h2', 'What accessibility does for a service business'),
    paragraph(
      bold('More people finish what they came to do.'),
      " Clear contrast, large tap targets, and labeled forms help everyone: the customer on a cracked phone in a crawl space, the one holding a sleeping baby, the one whose eyesight isn't what it was. Accessibility work is usability work, and usability is what turns a visit into a call."
    ),
    paragraph(
      bold('Search engines read your site the way a screen reader does.'),
      " Google can't see your page. It reads the structure: headings, link text, image descriptions, page language. The markup that lets a blind customer find your services is the same markup that tells a search engine what you do and where you do it."
    ),
    paragraph(
      bold('It lowers your legal exposure.'),
      ' Plaintiffs filed ',
      link(
        '3,117 website accessibility lawsuits',
        'https://www.adatitleiii.com/2026/03/federal-court-website-accessibility-lawsuit-filings-bounce-back-in-2025/'
      ),
      " in federal court in 2025, up 27% from the year before. We're not lawyers and this isn't legal advice. But a site built to the standard from the start is a smaller target than one patched after a demand letter arrives."
    ),
    paragraph(
      "One warning: a widget that promises instant compliance with one line of code doesn't fix the page underneath. Accessibility has to be built in."
    ),

    heading('h2', 'What we did on braveneworg.com'),
    paragraph('We hold our own site to the standard we sell. Some of what that looks like:'),
    bulletList(
      [
        bold('A "Skip to content" link.'),
        " It's the first thing a keyboard user reaches, so nobody tabs through the whole menu on every page.",
      ],
      [
        bold('One clear heading outline per page.'),
        ' A single main heading, then sections in order, so a screen reader user can jump straight to pricing or process.',
      ],
      [
        bold('Everything works from the keyboard.'),
        ' Links, buttons, and the menu can be reached and used without a mouse, with a visible indicator showing where you are.',
      ],
      [
        bold('Contrast we measured.'),
        ' Text and controls meet AA contrast ratios, and tap targets are sized for thumbs.',
      ],
      [bold('Motion that respects your settings.'), ' If your device asks for reduced motion, the site honors it.'],
      [bold('Real phone and email links.'), ' Calling us is one tap, with no form in the way.']
    ),
    paragraph(
      'Then we tested it the way people use it. We went through the site with only a keyboard. We listened to it with a screen reader. And we run automated accessibility checks to catch what a manual pass misses.'
    ),
    paragraph(
      'Automated tools matter, but they catch only part of the problem. Whether a page makes sense read aloud takes a person.'
    ),

    heading('h2', 'For the developers reading'),
    paragraph(
      "None of this is exotic. It's semantic HTML first: real ",
      code('<button>'),
      ' and ',
      code('<a>'),
      ' elements, landmarks, one ',
      code('<h1>'),
      ', a ',
      code('lang'),
      " attribute, labels tied to inputs. ARIA comes last, and only where native elements run out. In WebAIM's data, pages using ARIA averaged more detected errors than pages without it."
    ),
    paragraph(
      'Style ',
      code(':focus-visible'),
      ' instead of removing outlines. Check contrast at the design-token level, not per component. Wrap animation in ',
      code('prefers-reduced-motion'),
      ". Meet WCAG 2.2's 24 by 24 pixel minimum target size. Run an automated checker in your pipeline, then do a keyboard pass and a screen reader pass by hand before you ship. The six most common failures on the web are all catchable in code review."
    ),

    heading('h2', 'Where to start'),
    paragraph(
      'You can run a rough check on your own site in five minutes. Put the mouse away and press Tab. Can you see where you are? Can you reach your phone number and your contact form? Zoom the page to 200%. Read your lightest gray text on your phone, outdoors.'
    ),
    paragraph(
      'If any of that goes badly, your customers are hitting the same wall. ',
      link('Request a website audit', 'https://braveneworg.com/audit'),
      " and we'll record a video walking through what we find on your site and what we'd fix first. Fast, mobile-first, accessible websites for Triangle service businesses are what we build."
    )
  ),
};

/**
 * Launch copy, not seeded content: the seed writes a post once and never
 * updates it, so the admin owns every article from its first publish on
 * (`CONTEXT.md`, "Launch copy"). Both posts are published on the live site,
 * so a new database starts with them published too. A post the owner has not
 * published yet is written here as a draft, for them to date and publish.
 */
export const buildPosts = ({ categories }: { categories: SeedIds }): PostSeed[] => [
  phonePost(categories),
  ACCESSIBILITY_POST,
];

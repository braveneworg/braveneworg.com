/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { RequiredDataFromCollectionSlug } from 'payload';

import { priceToken } from '@/lib/price-tokens';

import { bold, bulletList, code, heading, link, paragraph, richText } from './lexical';
import { idsFor, type SeedIds } from './refs';

export type PostSeed = RequiredDataFromCollectionSlug<'posts'>;

const FOR_OWNERS = 'for-owners';

/** Who all four articles are by (owner, 2026-11-23). The admin's field takes any other name for a later one. */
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
  // No search title of its own, as on the live site: a result shows the
  // headline. The seed held a shorter one that never reached the live
  // article, and the owner asked for the live site's (2026-11-26).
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
 * excerpt names the business without ", LLC", as the owner wrote it: the
 * seed adds none to wording that is the owner's own (2026-11-22;
 * `scripts/legal-name.spec.ts`). The article opened with the excerpt's two
 * paragraphs until the owner took them out of it on 2026-11-23: the page
 * prints the excerpt above the article.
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
  // The owner's search title and description as the live site has them, the
  // line break in the description included. The seed held a shorter title
  // and one line; the owner asked for the live site's (2026-11-26). The
  // page's tag has it on one line all the same (`buildMetadata`).
  meta: {
    title: 'Why an accessible website matters to your customers',
    description:
      'Many businesses hear "accessibility" and think of a legal checkbox.\nAn accessible website helps people see the screen, use a mouse, or hear a video.',
  },
  _status: 'published',
  content: richText(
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
 * The third article, the owner's own: written in the admin, dated
 * 2026-11-22, published on 2026-11-23 and mirrored here from the live site
 * the same day, copied by a script, not retyped. No category, no hero
 * image, their search title and description as they typed them. Two things
 * are not as they are stored there, and neither is the owner's wording. The
 * spaces beside every link and every bold run are ordinary ones, where the
 * editor left non-breaking spaces (7 here, 22 in the fourth article), as in
 * the towns' copy. And no block states an alignment, where the editor
 * stored "start" on every heading, paragraph and list item of both
 * articles. The live page writes that out as left-aligned, which is how
 * the text is drawn without it. A comparison with the live site shows both
 * differences and means neither.
 */
const MAINTENANCE_POST: PostSeed = {
  title: "Your Website Isn't Finished at Launch: Why Updates and Backups Matter",
  slug: 'your-website-isnt-finished-at-launch-why-updates-and-backups-matter',
  excerpt:
    'Launching a website feels like the finish line. It is closer to the starting line. From the day your site goes live, the software it runs on starts to age, and new security flaws are discovered in that software all the time. A site that was solid at launch can become an easy target a year later without anyone touching it.\n\nAt Brave New Org, we treat maintenance as part of the job, not an optional extra. Two habits do most of the work: fixing vulnerabilities quickly and keeping reliable backups. Here is why both matter and how we handle them for you.',
  author: OWNER,
  publishedAt: '2026-11-22T12:00:00.000Z',
  categories: [],
  meta: {
    title: 'Your Website at Launch: Why Updates and Backups Matter',
    description:
      'Launching a website feels like the finish line. From the day your site goes live, the software it runs on ages, and new security flaws surface',
  },
  _status: 'published',
  content: richText(
    heading('h2', 'Outdated software is an open door'),
    paragraph(
      'Modern websites are assembled from hundreds of open-source building blocks called dependencies: the framework, the image tools, the form handlers, and the libraries those libraries rely on. That is a strength. Your site stands on code that thousands of other projects use and test every day.'
    ),
    paragraph(
      'The catch is what happens when a flaw is found in one of those packages. The flaw is announced publicly so that everyone can fix it, and attackers read the same announcements. They run automated scans across the internet looking for sites still on the vulnerable version. They are not singling out your business. They are looking for anyone who has not updated.'
    ),
    paragraph(
      'A compromised site can leak customer data, serve spam or malware to your visitors, get flagged by browsers and search engines, or go offline entirely. Cleaning up afterward costs far more, in money and in trust, than staying current would have.'
    ),

    heading('h2', 'How we use Dependabot to stay ahead'),
    paragraph(
      'We keep the sites we maintain on GitHub and turn on ',
      link(
        'Dependabot',
        'https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-security-updates'
      ),
      ", GitHub's automated dependency tool. It does three jobs for us:"
    ),
    bulletList(
      [
        bold('It watches.'),
        ' Dependabot checks the packages your site uses against known vulnerabilities and alerts us when one of them is affected.',
      ],
      [
        bold('It proposes the fix.'),
        ' For a vulnerable package, it opens a pull request, which is a ready-made change that moves your site to a patched version.',
      ],
      [
        bold('It keeps things current.'),
        ' On a regular schedule it also proposes routine version updates, even when no vulnerability is known, so your site never drifts far behind.',
      ]
    ),
    paragraph(
      'We review those updates and roll them out. Because they arrive as small, frequent changes, each one is easy to check and low risk to ship. That is the difference between a quick patch this week and a painful overhaul after two years of neglect.'
    ),
    paragraph(
      'It also shortens the gap between a flaw being announced and your site being protected. That gap is exactly what attackers count on.'
    ),

    heading('h2', 'Backups: the safety net for the bad day'),
    paragraph(
      'No amount of patching makes a site invulnerable, and attacks are not the only threat. Servers fail. Hosting providers have outages. Someone deletes the wrong folder. An update misbehaves. So we do not only work to prevent the bad day. We plan for it.'
    ),
    paragraph('We make regular backups of three things:'),
    bulletList(
      [bold('Your media.'), ' The images, video, audio, and documents you have uploaded.'],
      [bold('Your data.'), ' The database behind the site: your content, customer records, orders, and settings.'],
      [bold('Your website itself.'), ' The code and configuration needed to rebuild it and get it running again.']
    ),
    paragraph(
      'With all three, we can restore your site to a recent, known-good state instead of starting over. Whether the cause is an attack or an ordinary failure, you are not left without a website.'
    ),

    heading('h2', 'What this means for you'),
    paragraph(
      'You should not have to think about any of this. Updates and backups are quiet work, and when they are done well, nothing happens: no breach, no lost orders, no frantic morning spent wondering where your site went. That uneventfulness is the product.'
    ),
    paragraph(
      'Prevention and recovery work as a pair. Frequent updates make a compromise far less likely. Regular backups make sure that if something does go wrong, it is a setback measured in hours, not the end of your online presence.'
    ),
    paragraph(
      'If your site has not been updated since it launched, or you are not sure a recent backup exists, get in touch. We are happy to take a look and tell you where you stand.'
    )
  ),
};

/**
 * The fourth article, the owner's own, dated and published on 2026-11-23
 * and mirrored the same way. It links the audit page by its full address,
 * as the owner typed it.
 */
const LOCAL_SEARCH_POST: PostSeed = {
  title: 'How We Get Your Business Found in Local Search and Beyond',
  slug: 'how-we-get-your-business-found-in-local-search-and-beyond',
  excerpt:
    'A website only earns its keep when the people looking for you can find it. Someone in Wake Forest types "emergency plumber near me" at 9 p.m. and calls one of the first three businesses they see. If you aren\'t one of them, the quality of your website never comes into it.\n\nAt Brave New Org, search visibility is part of how we build and maintain every customer site. This post walks through what we do, in the order we do it, and why each step matters to your phone ringing.',
  author: OWNER,
  publishedAt: '2026-11-23T12:00:00.000Z',
  categories: [],
  meta: {
    title: 'How We Get Your Business Found in Local Search and Beyond',
    description:
      'A website only earns its keep when the people looking for you can find it. Local SEO helps that happen.',
  },
  _status: 'published',
  content: richText(
    heading('h2', 'First, a site search engines can read'),
    paragraph("Local tactics don't help a site Google can't crawl or understand, so we start with the groundwork."),
    bulletList(
      [
        bold('Every public page is open to indexing.'),
        ' We submit a sitemap through Google Search Console and confirm your pages are in Google\'s index. One stray "noindex" setting can hide an entire site, so we check for it at every launch.',
      ],
      [
        bold('Each page says what it is.'),
        ' Every page gets its own title and description, written in plain words: what you do and where you do it.',
      ],
      [
        bold('Your business details are machine-readable.'),
        ' We add structured data, a small block of code that gives search engines your name, phone number, hours, and service area without making them guess.',
      ],
      [
        bold('Pages load fast on a phone.'),
        " Local searches often happen in a truck or a parking lot. We build to Google's ",
        link('Core Web Vitals', 'https://web.dev/articles/defining-core-web-vitals-thresholds'),
        ' targets, which means your main content shows up within 2.5 seconds.',
      ],
      [
        bold('The structure is clean.'),
        ' Proper headings, real links, and described images make a site easier for screen readers and for search engines. Accessibility work and SEO work overlap more than most people expect.',
      ]
    ),

    heading('h2', 'Then, the local signals'),
    paragraph(
      'Google says local results come down to ',
      link('three things', 'https://support.google.com/business/answer/7091?hl=en'),
      ": relevance, distance, and prominence. We can't move your shop closer to the customer. We can work on the other two."
    ),
    bulletList(
      [
        bold('Google Business Profile.'),
        ' This is the listing that appears in Google Maps and in the box of three businesses above the regular results. We help you claim it, verify it, and fill in every field: category, services, hours (holiday hours too), service area, and photos of real work.',
      ],
      [
        bold('The same details everywhere.'),
        " Your name, address, and phone number should match exactly on your website, your Business Profile, and listings like Bing Places, Apple Maps, and Yelp. Mismatches make search engines less sure they're looking at one business.",
      ],
      [
        bold('Reviews.'),
        " Review count and rating both feed into prominence. We set you up with a direct review link you can text to a customer after a job, and we encourage you to reply to every review. We never buy reviews or trade discounts for them, because that breaks Google's rules and can get a profile suspended.",
      ],
      [
        bold('Pages for what you do and where.'),
        " A page for each service, and for the towns you serve when you have something specific to say about them. We don't copy one page thirty times and swap the town name. Google's spam policies cover exactly that.",
      ]
    ),

    heading('h2', 'Content that answers what customers ask'),
    paragraph(
      'People type questions into search, not business names. "How much does it cost to replace a water heater?" "Do I need a permit to build a deck in Wake County?" The business that answers well gets the visit, and often the call.'
    ),
    paragraph(
      "You already answer these questions on the phone every week. We help you turn those answers into pages and posts, written from your own experience and illustrated with photos of your own jobs. That's the kind of content Google's guidance asks for, and it's the kind a competitor can't copy."
    ),

    heading('h2', 'Beyond the map'),
    paragraph("Local search is where most service businesses win customers, but it isn't the only place people look."),
    bulletList(
      [
        bold('Other search engines.'),
        " We submit your site to Bing Webmaster Tools as well as Google. It takes a few minutes, and Bing's index feeds several other search tools.",
      ],
      [
        bold('AI answers.'),
        " More searches now end in an AI-written summary. Google's ",
        link(
          'guidance for site owners',
          'https://developers.google.com/search/docs/fundamentals/ai-optimization-guide'
        ),
        ' says these features run on the same ranking systems as regular search, need no special files or markup, and draw on Business Profiles for local results. So we don\'t sell "AI optimization" as a separate product. The groundwork above is the optimization.',
      ],
      [
        bold('Links and mentions.'),
        " Prominence depends partly on who links to you. We help you find the honest ones: your chamber of commerce, suppliers and manufacturers you're certified with, trade associations, and local news. We don't buy links.",
      ]
    ),

    heading('h2', "Knowing whether it's working"),
    paragraph('Rankings matter only if they turn into calls, so we set up measurement at launch.'),
    bulletList(
      [
        bold('Google Search Console'),
        ' shows which searches bring up your site, which pages are indexed, and any problems Google ran into.',
      ],
      [
        bold('Google Analytics'),
        ' shows how many visitors arrive from search and what they do next. We track the actions that count for your business, such as a quote request or a tap on your phone number.',
      ],
      [
        bold('Your Business Profile'),
        ' reports how many people called or asked for directions straight from the listing.',
      ]
    ),
    paragraph('Together these tell you which pages earn their place and which need work.'),

    heading('h2', 'What to expect'),
    paragraph(
      'Search visibility builds over time. A new site can take a few weeks to be indexed and a few months to settle into its rankings. Reviews and links add up job by job.'
    ),
    paragraph(
      'Nobody can promise you the top spot. Google is blunt about it: "There\'s no way to request or pay for a better local ranking on Google." What we can promise is the work described here, done properly and kept up.'
    ),
    paragraph(
      'Want to know where your site stands today? ',
      link('Request a website audit', 'https://www.braveneworg.com/audit'),
      " and we'll show you what search engines see when they look at your business."
    )
  ),
};

/**
 * Launch copy, not seeded content: the seed writes a post once and never
 * updates it, so the admin owns every article from its first publish on
 * (`CONTEXT.md`, "Launch copy"). All four posts are published on the live
 * site, so a new database starts with them published too, in the order of
 * their dates. A post the owner has not published yet is written here as a
 * draft, for them to date and publish.
 */
export const buildPosts = ({ categories }: { categories: SeedIds }): PostSeed[] => [
  phonePost(categories),
  ACCESSIBILITY_POST,
  MAINTENANCE_POST,
  LOCAL_SEARCH_POST,
];

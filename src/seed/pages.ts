/* Copyright (c) 2026 Brave New Org, LLC. All rights reserved.
 * This file is the site's content, not code, and is not covered by the
 * Mozilla Public License 2.0. See NOTICE.md. */

import type { RequiredDataFromCollectionSlug } from 'payload';

import { priceToken } from '@/lib/price-tokens';
import type { QuoteBandBlock } from '@/payload-types';

import { privacyPolicy, termsOfService } from './legal';
import { bold, paragraph, paragraphs, richText } from './lexical';
import { idsFor, type SeedIds } from './refs';
import { MAPS_URL, siteSettingsSeed } from './site-settings';

export type PageSeed = RequiredDataFromCollectionSlug<'pages'>;
type Layout = PageSeed['layout'];

export interface SeedRefs {
  services: SeedIds;
  caseStudies: SeedIds;
  towns: SeedIds;
  media: SeedIds;
}

const AUDIT_CTA = { label: 'Request a website audit', href: '/audit' };
const NCPS = 'north-carolina-pro-services';
const MKELLEY33 = 'mkelley33';
const FAKE_FOUR = 'fake-four-inc';
const NCPS_SCREENSHOT = 'ncpsweb-phone-2026-11-30.png';
const FAKE_FOUR_SCREENSHOT = 'fakefourrecords-mobile-1.webp';
const MKELLEY33_SCREENSHOT = 'mkelley33-2026-11-30-phone.webp';
const HEADSHOT = '2026-20-31-headshot.jpg';
/** The owner's eyebrow line, on the home, about and contact heroes. */
const EYEBROW = 'Serving the Triangle, surrounding communities, and beyond';
const FEATURED_SERVICES = ['launch-site', 'rebuild', 'growth-site'];
const ALL_SERVICES = ['website-audit', ...FEATURED_SERVICES, 'care-plan'];
const ALL_TOWNS = ['wake-forest', 'raleigh', 'durham', 'cary', 'apex', 'chapel-hill'];

// Copy is from the owner's business plan: the website table, the
// positioning section ("Lead with those four outcomes") and the sales
// conversation, worded as the "3 · Blueprint" design words it. Answers in the
// FAQ restate the proposal terms.
const auditBanner: Layout[number] = {
  blockType: 'ctaBanner',
  heading: 'Send us your website.',
  body: "Within 2 business days of payment we'll send back a 5-minute recorded video: what's slow, what's broken on a phone, and what to fix first.",
  icon: 'video',
  cta: AUDIT_CTA,
};

/**
 * The quote band (owner, 2026-11-22): flush under the packages on the home
 * page and on the Services page, for a visitor none of them fits. The
 * sentence is the owner's, "one of" added with their agreement, and the four
 * words in bold are theirs to move in the admin. The band's buttons, its
 * "or email us at" and the phone and email from Site settings are not held
 * here: the band draws them.
 */
export const quoteBand: QuoteBandBlock = {
  blockType: 'quoteBand',
  sentence: richText(
    paragraph(
      "If one of the packages above doesn't fit your needs, ",
      bold('tell us what you want'),
      ' for your website by choosing one of the following ways to let us know:'
    )
  ),
};

/** "Wake Forest, NC", linked to the town's map. */
const LOCATION = { label: `${siteSettingsSeed.locality}, ${siteSettingsSeed.region}`, href: MAPS_URL };

const homeLayout = ({ services, caseStudies, towns, media }: SeedRefs): Layout => [
  {
    blockType: 'hero',
    location: LOCATION,
    eyebrow: EYEBROW,
    heading: 'Websites that bring Triangle service businesses more calls.',
    subheading: 'Fast, mobile-first, accessible, and built by a senior engineer in Wake Forest.',
    primaryCta: AUDIT_CTA,
    secondaryCta: { label: 'See our work', href: '/work' },
    // The phone screenshot of ncpsweb.com, captured from the live site
    // (`media.ts`); the placeholder holds the frame if the image is ever removed.
    image: idsFor(media, 'media', [NCPS_SCREENSHOT])[0],
    imagePlaceholder: 'Phone screenshot: client site, above the fold',
    // The case study link above the frame and the live site link below it.
    imageWebsite: 'https://ncpsweb.com',
    imageCaseStudy: idsFor(caseStudies, 'case-studies', [NCPS])[0],
  },
  {
    blockType: 'statRow',
    stats: [
      // The first value and the four labels are the owner's, as edited in the admin (mirrored 2026-11-23).
      { value: '<2 s', label: 'Less than 2 seconds to load on a phone', icon: 'zap' },
      { value: 'AA', label: 'WCAG AA 2.2 every page accessible to every customer', icon: 'person-standing' },
      { value: '24/7', label: 'Monitored, backed up, patched', icon: 'shield-check' },
      { value: 'Local', label: 'Found in Google Maps', icon: 'map-pin', href: LOCATION.href },
    ],
  },
  // The owner's place for the towns (2026-11-21): on the white under the
  // stats, above the packages' paper band, not at the foot of the page.
  { blockType: 'townsServed', heading: 'Towns we serve', towns: idsFor(towns, 'towns', ALL_TOWNS) },
  {
    blockType: 'packagesGrid',
    // The owner's heading, as edited in the admin (mirrored 2026-11-10).
    heading: 'Flexible prices. No surprises. Financing available.',
    intro: 'Pick the package that fits where your business is today.',
    services: idsFor(services, 'services', FEATURED_SERVICES),
    note: `Every site can stay on a Care Plan: hosting, backups, monitoring and monthly changes from ${priceToken('carePlanEssentialPrice')}/mo.`,
    noteIcon: 'wrench',
  },
  quoteBand,
  {
    // The sales conversation from the plan: audit, call, one-page proposal, deposit.
    blockType: 'processSteps',
    heading: 'How it works',
    steps: [
      {
        title: 'Audit',
        description: 'A recorded video of your site on a phone, within 2 business days.',
        icon: 'video',
      },
      { title: '20-minute call', description: 'About your business, not the site.', icon: 'message-circle' },
      { title: 'One-page proposal', description: 'A single recommended package.', icon: 'file-text' },
      { title: 'Deposit', description: '50% deposit to schedule, 50% at launch.', icon: 'wallet' },
    ],
  },
  {
    blockType: 'caseStudyTeaser',
    heading: 'Case study · Home services',
    icon: 'home',
    caseStudy: idsFor(caseStudies, 'case-studies', [NCPS])[0],
  },
  { blockType: 'testimonials', heading: 'Reviews', testimonials: [] },
  auditBanner,
];

// The hero is the owner's, as edited in the admin (mirrored 2026-11-10): the
// eyebrow, their subheading and the mkelley33.com screenshot in the phone frame. The case study link above the
// frame and the live site link below it are the owner's rule for every phone screenshot (2026-11-14; the order is
// theirs too, 2026-12-04).
const servicesLayout = ({ services, caseStudies, media }: SeedRefs): Layout => [
  {
    blockType: 'hero',
    eyebrow: 'Services that grow and strengthen your business',
    heading: 'Services',
    subheading: 'Four flexibly-priced products and one recurring plan.',
    image: idsFor(media, 'media', [MKELLEY33_SCREENSHOT])[0],
    imageWebsite: 'https://mkelley33.com',
    imageCaseStudy: idsFor(caseStudies, 'case-studies', [MKELLEY33])[0],
  },
  {
    blockType: 'packagesGrid',
    heading: 'Packages',
    // The owner asked for a line under the heading (2026-11-15): the hero's phone hangs beside it, and the heading
    // holds the list below the phone's foot. What it says of prices and payment is the plan's "Services and pricing".
    intro:
      'Every package is listed below with what it includes, its starting price and how long it takes. Each project is scoped for you from that price, and the payment schedule is agreed in your proposal. Financing is available.',
    services: idsFor(services, 'services', ALL_SERVICES),
  },
  quoteBand,
  {
    blockType: 'faq',
    heading: 'Questions',
    items: [
      {
        question: 'How long does it take?',
        answer: 'Launch Site: 3 weeks. Rebuild: 4–6 weeks. Growth Site: 6–8 weeks.',
      },
      {
        question: 'What do I provide?',
        answer: 'Your content, by a date we agree in writing. If it arrives later, the timeline moves.',
      },
      { question: 'Who owns it?', answer: 'You own the site and the domain. We hold hosting only under a Care Plan.' },
      {
        question: 'What if I already have a site?',
        answer:
          "That's what the Rebuild is for: everything in Launch plus content migration, portfolio/case-study pages, booking or payments, redirects, 2 rounds of revisions.",
      },
    ],
  },
  auditBanner,
];

const simplePage = (heading: string, subheading: string, ...body: string[]): Layout => [
  { blockType: 'hero', heading, subheading },
  { blockType: 'richText', content: paragraphs(...body) },
];

// The owner's About page, as edited in the admin: links to LinkedIn and to
// mkelley33.com in place of the audit CTAs, the Fake Four work in progress in
// the phone frame, and the headshot beside the bio. The placeholder only holds
// the slot should the photo ever be removed in the admin. The heading and the
// line under it are the owner's too (mirrored 2026-11-21). The heading stops
// at the name, as the owner wrote it: the seed adds no ", LLC" to wording
// that is the owner's own (2026-11-22; `scripts/legal-name.spec.ts`).
const aboutLayout = ({ caseStudies, media }: SeedRefs): Layout => [
  {
    blockType: 'hero',
    eyebrow: EYEBROW,
    heading: 'About Brave New Org',
    subheading: 'Website application design and development by Michaux Kelley, senior engineer in Wake Forest, NC',
    primaryCta: { label: 'Connect with me on LinkedIn', href: 'https://www.linkedin.com/in/mkelley33/' },
    secondaryCta: { label: 'Visit my technical blog and website', href: 'https://mkelley33.com' },
    image: idsFor(media, 'media', [FAKE_FOUR_SCREENSHOT])[0],
    imagePlaceholder: 'Re-design and development of Fake Four Inc. (Work in Progress)',
    // The staging site of the redesign in the frame (owner, 2026-11-10); the public site is still
    // fakefourinc.com. Point this, and the case study's `website`, there once the redesign launches.
    imageWebsite: 'https://fakefourrecords.com',
    imageCaseStudy: idsFor(caseStudies, 'case-studies', [FAKE_FOUR])[0],
  },
  {
    blockType: 'profile',
    image: idsFor(media, 'media', [HEADSHOT])[0],
    imagePlaceholder: 'Headshot',
    content: paragraphs(
      '10+ years building for Cisco, Centene and NCR.',
      "What that means for a local business: your site loads in under two seconds on a phone, works for customers with disabilities, won't get hacked or go down, and shows up in local Google results."
    ),
  },
  auditBanner,
];

/**
 * The sentence under each page's title in a search result (the SEO tab's
 * Description). Without one a page falls back to its hero's subheading,
 * which is a line for the page and too short for a result. Each is drawn
 * from the plan and from what the page itself says. `seed-data.spec.ts`
 * holds every page to one.
 */
const DESCRIPTIONS = new Map<string, string>([
  [
    'home',
    'Fast, mobile-first, accessible websites for Triangle service businesses, built by a senior engineer in Wake Forest, NC. Start with a website audit.',
  ],
  [
    'services',
    'A website audit, three website packages and a monthly Care Plan, each with what it includes, its starting price and how long it takes.',
  ],
  [
    'work',
    "Case studies from Brave New Org, LLC: a Triangle home renovation company, an independent record label and the founder's own site.",
  ],
  [
    'about',
    'Michaux Kelley, founder and principal engineer of Brave New Org, LLC: a senior engineer in Wake Forest, NC, building websites for local service businesses.',
  ],
  [
    'audit',
    "Send us your website. Within 2 business days of payment you get a 5-minute recorded video: what's slow, what's broken on a phone and what to fix first.",
  ],
  // Written for the quote page (2026-11-22) from the plan's positioning: who the business builds for and where. It
  // promises a reply and no time for one, since the owner has committed to none.
  [
    'quote',
    'Tell Brave New Org, LLC what you want for your website, in your own words, and we will reply with a quote. For service businesses across the Triangle.',
  ],
  [
    'contact',
    'Tell Brave New Org, LLC what you need and how to reach you. Web design for local service businesses in Wake Forest and across the Triangle.',
  ],
  ['privacy', 'What information braveneworg.com collects, how Brave New Org, LLC uses it, and the choices you have.'],
  ['terms', 'The terms that apply when you use braveneworg.com or buy a website audit from Brave New Org, LLC.'],
]);

export const buildPages = (refs: SeedRefs): PageSeed[] => {
  const page = (title: string, slug: string, layout: Layout): PageSeed => ({
    title,
    slug,
    layout,
    meta: { description: DESCRIPTIONS.get(slug) },
    _status: 'published',
  });

  return [
    page('Home', 'home', homeLayout(refs)),
    page('Services', 'services', servicesLayout(refs)),
    page(
      'Work',
      'work',
      simplePage(
        'Work',
        'Case studies with real numbers.',
        "If you ever need payments, accounts or a store, we've built harder things than that."
      )
    ),
    page('About', 'about', aboutLayout(refs)),
    page(
      'Request a website audit',
      'audit',
      simplePage(
        'Request a website audit',
        'A recorded video within 2 business days of payment.',
        '5-minute recorded video: mobile experience, speed, accessibility, local SEO, one clear fix list.',
        `A website audit is ${priceToken('auditPrice')}.`
      )
    ),
    // The route adds the quote form under the hero. The heading is the page's
    // name and nothing stands under it (owner, 2026-11-22). The page is not
    // in the header or the footer: the quote band leads to it.
    page('Request a quote', 'quote', [{ blockType: 'hero', heading: 'Request a quote' }]),
    // The route adds the form and, from Site settings, the public email and
    // phone. No reply-time promise: the plan makes none for contact. The
    // location line and eyebrow are the owner's, with the short Maps link
    // they chose for this page.
    page('Contact', 'contact', [
      {
        blockType: 'hero',
        location: { label: LOCATION.label, href: 'https://maps.app.goo.gl/uwWkttmXFnyHn4CK8' },
        eyebrow: EYEBROW,
        heading: 'Contact',
        subheading: 'Tell us what you need and how to reach you.',
      },
    ]),
    // The two legal documents (`legal.ts`), each under a hero that names it.
    // The footer links keep their short labels, "Privacy" and "Terms".
    page('Privacy Policy', 'privacy', [
      { blockType: 'hero', heading: 'Privacy Policy', subheading: 'How this site handles your information.' },
      { blockType: 'richText', content: privacyPolicy },
    ]),
    page('Terms of Service', 'terms', [
      { blockType: 'hero', heading: 'Terms of Service', subheading: 'The terms for using this site.' },
      { blockType: 'richText', content: termsOfService },
    ]),
  ];
};

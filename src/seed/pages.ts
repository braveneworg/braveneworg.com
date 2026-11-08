import type { RequiredDataFromCollectionSlug } from 'payload';

import { paragraphs } from './lexical';
import { idsFor, type SeedIds } from './refs';
import { MAPS_URL, siteSettingsSeed } from './site-settings';

export type PageSeed = RequiredDataFromCollectionSlug<'pages'>;
type Layout = PageSeed['layout'];

export interface SeedRefs {
  services: SeedIds;
  caseStudies: SeedIds;
  towns: SeedIds;
}

const AUDIT_CTA = { label: 'Request a website audit', href: '/audit' };
const NCPS = 'north-carolina-pro-services';
const FEATURED_SERVICES = ['launch-site', 'rebuild', 'growth-site'];
const ALL_SERVICES = ['website-audit', ...FEATURED_SERVICES, 'care-plan'];
const ALL_TOWNS = ['wake-forest', 'raleigh', 'durham', 'cary', 'apex', 'chapel-hill'];

// Copy is from `brave-new-org-business-plan.md`: the website table, the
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

/** "Wake Forest, NC", linked to the town's map. */
const LOCATION = { label: `${siteSettingsSeed.locality}, ${siteSettingsSeed.region}`, href: MAPS_URL };

const homeLayout = ({ services, caseStudies, towns }: SeedRefs): Layout => [
  {
    blockType: 'hero',
    location: LOCATION,
    eyebrow: 'Serving the Triangle, surrounding communities, and beyond',
    heading: 'Websites that bring Triangle service businesses more calls.',
    subheading: 'Fast, mobile-first, accessible, and built by a senior engineer in Wake Forest.',
    primaryCta: AUDIT_CTA,
    secondaryCta: { label: 'See our work', href: '/work' },
    // TODO: a phone screenshot of a client site pending from the owner.
    imagePlaceholder: 'Phone screenshot: client site, above the fold',
  },
  {
    blockType: 'statRow',
    stats: [
      { value: '< 2s', label: 'to load on a phone', icon: 'zap' },
      { value: 'AA', label: 'WCAG 2.2 accessible, every page', icon: 'person-standing' },
      { value: '24/7', label: 'monitored, backed up, patched', icon: 'shield-check' },
      { value: 'Local', label: 'found in Google Maps', icon: 'map-pin', href: LOCATION.href },
    ],
  },
  {
    blockType: 'packagesGrid',
    heading: 'Fixed prices. No surprises.',
    intro: 'Pick the package that fits where your business is today.',
    services: idsFor(services, 'services', FEATURED_SERVICES),
    note: 'Every site can stay on a Care Plan: hosting, backups, monitoring and monthly changes from $149/mo.',
    noteIcon: 'wrench',
  },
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
  { blockType: 'townsServed', heading: 'Towns we serve', towns: idsFor(towns, 'towns', ALL_TOWNS) },
  auditBanner,
];

const servicesLayout = ({ services }: SeedRefs): Layout => [
  { blockType: 'hero', heading: 'Services', subheading: 'Four fixed-price products and one recurring plan.' },
  { blockType: 'packagesGrid', heading: 'Packages', services: idsFor(services, 'services', ALL_SERVICES) },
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

export const buildPages = (refs: SeedRefs): PageSeed[] => {
  const page = (title: string, slug: string, layout: Layout): PageSeed => ({
    title,
    slug,
    layout,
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
    // The headshot slot is held by a placeholder until the owner uploads the
    // photo in the admin.
    page('About', 'about', [
      { blockType: 'hero', heading: 'About', subheading: 'A senior engineer in Wake Forest.' },
      {
        blockType: 'profile',
        imagePlaceholder: 'Headshot',
        content: paragraphs(
          '10+ years building for Cisco, Centene and NCR.',
          "What that means for a local business: your site loads in under two seconds on a phone, works for customers with disabilities, won't get hacked or go down, and shows up in local Google results."
        ),
      },
      auditBanner,
    ]),
    page(
      'Request a website audit',
      'audit',
      simplePage(
        'Request a website audit',
        'A recorded video within 2 business days of payment.',
        '5-minute recorded video: mobile experience, speed, accessibility, local SEO, one clear fix list.',
        'A website audit is $250.'
      )
    ),
    // The route adds the form and, from Site settings, the public email and
    // phone. No reply-time promise: the plan makes none for contact.
    page('Contact', 'contact', [
      { blockType: 'hero', heading: 'Contact', subheading: 'Tell us what you need and how to reach you.' },
    ]),
    // TODO: privacy policy and terms pending from the owner.
    page(
      'Privacy',
      'privacy',
      simplePage('Privacy', 'How this site handles your information.', 'This page is being written.')
    ),
    page('Terms', 'terms', simplePage('Terms', 'The terms for using this site.', 'This page is being written.')),
  ];
};

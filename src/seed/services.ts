import type { RequiredDataFromCollectionSlug } from 'payload';

export type ServiceSeed = RequiredDataFromCollectionSlug<'services'>;

const items = (...list: string[]): { item: string }[] => list.map((item) => ({ item }));

// Verbatim from the "Services and pricing" table in
// `brave-new-org-business-plan.md`. `seed-data.spec.ts` checks the prices and
// timelines against it.
// TODO: `whoFor` on each package pending from the owner; the plan does not
// say who each one is for.
export const serviceSeeds: ServiceSeed[] = [
  {
    title: 'Website Audit',
    slug: 'website-audit',
    summary: '5-minute recorded video: mobile experience, speed, accessibility, local SEO, one clear fix list',
    included: items('Mobile experience', 'Speed', 'Accessibility', 'Local SEO', 'One clear fix list'),
    // The owner confirmed this row: outreach audits are free, a requested one
    // is $250. The JSON-LD offer is the requested price.
    price: 'Free for outreach; $250 when requested',
    startingPrice: 250,
    timeline: '2 business days',
    icon: 'video',
    featured: false,
    order: 0,
  },
  {
    title: 'Launch Site',
    slug: 'launch-site',
    summary:
      '5–8 pages, mobile-first design, contact + quote form, Google Business Profile setup, basic on-page SEO, analytics, 1 round of revisions',
    included: items(
      '5–8 pages',
      'Mobile-first design',
      'Contact + quote form',
      'Google Business Profile setup',
      'Basic on-page SEO',
      'Analytics',
      '1 round of revisions'
    ),
    price: 'from $4,500',
    startingPrice: 4500,
    timeline: '3 weeks',
    icon: 'flag',
    featured: true,
    order: 1,
  },
  {
    title: 'Rebuild',
    slug: 'rebuild',
    summary:
      'Everything in Launch plus content migration, portfolio/case-study pages, booking or payments, redirects, 2 rounds of revisions',
    included: items(
      'Everything in Launch',
      'Content migration',
      'Portfolio/case-study pages',
      'Booking or payments',
      'Redirects',
      '2 rounds of revisions'
    ),
    price: 'from $8,500',
    startingPrice: 8500,
    timeline: '4–6 weeks',
    icon: 'hammer',
    featured: true,
    order: 2,
  },
  {
    title: 'Growth Site',
    slug: 'growth-site',
    summary:
      'Rebuild plus CMS the owner can edit, blog, service-area pages per town, review integration, conversion tracking',
    included: items(
      'Everything in Rebuild',
      'CMS the owner can edit',
      'Blog',
      'Service-area pages per town',
      'Review integration',
      'Conversion tracking'
    ),
    price: 'from $14,000',
    startingPrice: 14000,
    timeline: '6–8 weeks',
    icon: 'trending-up',
    featured: true,
    order: 3,
  },
  {
    title: 'Care Plan',
    slug: 'care-plan',
    summary:
      'Hosting, SSL, backups, uptime monitoring, security updates, 2 hrs/month of changes, quarterly performance + SEO report',
    included: items(
      'Hosting',
      'SSL',
      'Backups',
      'Uptime monitoring',
      'Security updates',
      '2 hrs/month of changes',
      'Quarterly performance + SEO report'
    ),
    price: '$149/mo (Essential) · $299/mo (Plus: 5 hrs, priority response)',
    startingPrice: 149,
    tiers: [
      { name: 'Essential', price: '$149/mo', details: null },
      { name: 'Plus', price: '$299/mo', details: '5 hrs, priority response' },
    ],
    timeline: 'ongoing',
    icon: 'wrench',
    featured: false,
    order: 4,
  },
];

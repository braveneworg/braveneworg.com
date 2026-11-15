import type { RequiredDataFromCollectionSlug } from 'payload';

import { priceToken } from '@/lib/price-tokens';

export type ServiceSeed = RequiredDataFromCollectionSlug<'services'>;

const items = (...list: string[]): { item: string }[] => list.map((item) => ({ item }));

// Verbatim from the "Services and pricing" table in
// `brave-new-org-business-plan.md`, except that each price is named by its
// token: the number is the Pricing global's, which starts at the plan's
// price (`PLAN_PRICES`) and is the owner's to change. `seed-data.spec.ts`
// checks the prices, read at the plan's, and the timelines against the plan.
// TODO: `whoFor` on each package pending from the owner; the plan does not
// say who each one is for.
export const serviceSeeds: ServiceSeed[] = [
  {
    title: 'Website Audit',
    slug: 'website-audit',
    summary: '5-minute recorded video: mobile experience, speed, accessibility, local SEO, one clear fix list',
    included: items('Mobile experience', 'Speed', 'Accessibility', 'Local SEO', 'One clear fix list'),
    // The owner decided there are no free audits: every audit is charged
    // the audit price, and the JSON-LD offer is that price.
    price: priceToken('auditPrice'),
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
    price: `from ${priceToken('launchSitePrice')}`,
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
    price: `from ${priceToken('rebuildPrice')}`,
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
    price: `from ${priceToken('growthSitePrice')}`,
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
    price: `${priceToken('carePlanEssentialPrice')}/mo (Essential) · ${priceToken('carePlanPlusPrice')}/mo (Plus: 5 hrs, priority response)`,
    tiers: [
      { name: 'Essential', price: `${priceToken('carePlanEssentialPrice')}/mo`, details: null },
      { name: 'Plus', price: `${priceToken('carePlanPlusPrice')}/mo`, details: '5 hrs, priority response' },
    ],
    timeline: 'ongoing',
    icon: 'wrench',
    featured: false,
    order: 4,
  },
];

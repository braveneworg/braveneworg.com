/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { RequiredDataFromCollectionSlug } from 'payload';

import { priceToken } from '@/lib/price-tokens';

export type ServiceSeed = RequiredDataFromCollectionSlug<'services'>;

const items = (...list: string[]): { item: string }[] => list.map((item) => ({ item }));

// Verbatim from the "Services and pricing" table in the owner's business
// plan, except that each price is named by its token: the number is the
// Pricing global's, which starts at the plan's price (`PLAN_PRICES`) and is
// the owner's to change. `seed-data.spec.ts` holds the prices, read at the
// plan's, and the timelines to the constants copied from the plan.
//
// The plan does not say who each package is for. The owner asked for the
// package pages to be filled out (2026-11-19), so each `whoFor` is drawn
// from what that package includes and from the plan's "Who we serve"; the
// wording is theirs to change in the admin, and to mirror back here.
//
// `meta.title` is what a search result shows. "Rebuild" and "Launch Site"
// are this business's names, so each title adds the words people search
// for; the layout closes it with the business name, 60 characters in all.
export const serviceSeeds: ServiceSeed[] = [
  {
    title: 'Website Audit',
    slug: 'website-audit',
    summary: '5-minute recorded video: mobile experience, speed, accessibility, local SEO, one clear fix list',
    included: items('Mobile experience', 'Speed', 'Accessibility', 'Local SEO', 'One clear fix list'),
    whoFor:
      'For an owner who wants to know what their website is costing them before spending anything on it. The audit is the first step toward every package, and the video and the fix list are yours whoever does the work.',
    meta: { title: 'Website audit for a local business' },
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
    whoFor:
      'For a service business with little to carry over: a new business, or one whose site was put together on Wix, Squarespace or GoDaddy and never worked on a phone. You get the pages customers look for, a way to call or ask for a quote on every one, and a listing on Google.',
    meta: { title: 'Launch Site: small business website' },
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
    whoFor:
      'For an established business whose site already has pages, photos and search results worth keeping. We move the content over, redirect the old addresses so old links still land on the right page, and add what the old site never had: a portfolio, booking or payments.',
    meta: { title: 'Rebuild: website redesign and migration' },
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
    whoFor:
      'For a business that serves several towns and wants to keep adding to its site: a page for each town, a blog, reviews on the page, and a CMS so you can edit it all yourself. It also tracks which visits turn into calls and quote requests.',
    meta: { title: 'Growth Site: website with blog and CMS' },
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
    whoFor:
      'For any owner who wants the website handled: hosted, backed up, monitored and kept up to date, with someone to call when something needs changing.',
    meta: { title: 'Care Plan: website maintenance' },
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

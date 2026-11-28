/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * One Next.js cache tag per Payload collection and global the site reads
 * through a cache. Each tag is the slug it belongs to. Repositories tag their
 * cached reads with these, and the hooks in `src/lib/hooks/revalidate.ts`
 * expire them on change. `audit-capacity` is the one tag whose global is not
 * public; it also covers the count of audit slots held, so the audit
 * request hooks expire it too.
 */
export const CACHE_TAGS = {
  pages: 'pages',
  services: 'services',
  caseStudies: 'case-studies',
  testimonials: 'testimonials',
  towns: 'towns',
  posts: 'posts',
  categories: 'categories',
  media: 'media',
  siteSettings: 'site-settings',
  header: 'header',
  footer: 'footer',
  pricing: 'pricing',
  auditCapacity: 'audit-capacity',
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

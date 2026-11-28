/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { MetadataRoute } from 'next';

/**
 * Whether search engines may crawl and index the site: the one switch.
 *
 * `false` keeps the published site closed to them in three ways, all read
 * from here. `robots.txt` keeps every crawler out of every path
 * (`robotsTxt`, `src/app/robots.ts`). Every page says `noindex, nofollow` in
 * its robots tag (`siteRobots`, the frontend layout's metadata). And every
 * response, pages, images, feeds and the API alike, carries the same words in
 * an `X-Robots-Tag` header (`robotsHeaderRules`, `next.config.ts`), for the
 * crawler that fetches a page whatever `robots.txt` says.
 *
 * Refusing the crawl is the owner's decision (2026-11-21), and it has a
 * price: a crawler that keeps out never reads a page's `noindex`, so a search
 * engine may still list the bare address of a page another site links to,
 * with no title or description.
 *
 * Opening the site is a pull request of its own: `true` here and in the pin
 * in `indexing.spec.ts`, nothing else (README "Launch checklist").
 */
export const SITE_INDEXABLE = true;

const INDEX = 'index, follow';
const NOINDEX = 'noindex, nofollow';

/** The `robots` of the frontend layout's metadata: what every page says unless it answers for itself. */
export const siteRobots = (indexable: boolean = SITE_INDEXABLE): { index: boolean; follow: boolean } => ({
  index: indexable,
  follow: indexable,
});

/** What Next writes into `<meta name="robots">` for `siteRobots`: the end-to-end check reads it off each page. */
export const robotsContent = (indexable: boolean = SITE_INDEXABLE): string => (indexable ? INDEX : NOINDEX);

/** A rule of `headers()` in `next.config.ts`. */
interface HeaderRule {
  source: string;
  headers: { key: string; value: string }[];
}

/**
 * The header rules `next.config.ts` adds for crawlers: none once the site is
 * open, and `X-Robots-Tag: noindex, nofollow` on every path while it is
 * closed. A meta tag reaches only a crawler that fetches and parses the
 * HTML; the header goes out with everything.
 */
export const robotsHeaderRules = (indexable: boolean = SITE_INDEXABLE): HeaderRule[] =>
  indexable ? [] : [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: NOINDEX }] }];

/**
 * What `robots.txt` says, for `src/app/robots.ts`. Open: every crawler is let
 * in, but not into the admin, the API or the styleguide, and the sitemap is
 * named. Closed: every crawler is kept out of every path, and no sitemap is
 * named, since it would list pages the same file forbids fetching.
 */
export const robotsTxt = (sitemapUrl: string, indexable: boolean = SITE_INDEXABLE): MetadataRoute.Robots =>
  indexable
    ? { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/styleguide'] }, sitemap: sitemapUrl }
    : { rules: { userAgent: '*', disallow: '/' } };

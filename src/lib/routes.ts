/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** The `pages` document served at `/`. */
export const HOME_SLUG = 'home';

/**
 * `pages` documents rendered by a route of their own (`/`, `/services`, …)
 * rather than by `[slug]`. `[slug]` 404s on these so no page has two URLs.
 */
export const DEDICATED_PAGE_SLUGS: ReadonlySet<string> = new Set([
  HOME_SLUG,
  'services',
  'work',
  'audit',
  'quote',
  'contact',
]);

export const pagePath = (slug: string): string => (slug === HOME_SLUG ? '/' : `/${slug}`);

export const servicePath = (slug: string): string => `/services/${slug}`;

export const caseStudyPath = (slug: string): string => `/work/${slug}`;

export const townPath = (slug: string): string => `/web-design/${slug}`;

export const postPath = (slug: string): string => `/blog/${slug}`;

/** The pay page for one Audit Request, keyed by its pay token (never its id). */
export const auditPayPath = (payToken: string): string => `/audit/pay/${payToken}`;

/** The page a client reads and pays an invoice on, keyed by the invoice's token (never its number or its id). */
export const invoicePath = (token: string): string => `/invoice/${token}`;

/** The page a client reads an estimate on, keyed by the estimate's token. */
export const estimatePath = (token: string): string => `/estimate/${token}`;

/** Where the quote form is served. */
export const QUOTE_PATH = '/quote';

/** Production serves `www` and redirects the bare domain to it; a link may name either. */
const siteHost = (host: string): string => (host.startsWith('www.') ? host.slice('www.'.length) : host);

const withoutTrailingSlash = (path: string): string => (path.endsWith('/') ? path.slice(0, -1) : path);

/**
 * Whether a link leads to one page of this site, named by its path: relative
 * or absolute, with or without a query, a hash or a trailing slash. Read
 * against the address of the page the link is on. Anything below the page
 * is a different page, and so is the same path on another site.
 */
export const isPageHref = (href: string, pageUrl: string, path: string): boolean => {
  if (!URL.canParse(href, pageUrl)) {
    return false;
  }

  const link = new URL(href, pageUrl);

  return siteHost(link.host) === siteHost(new URL(pageUrl).host) && withoutTrailingSlash(link.pathname) === path;
};

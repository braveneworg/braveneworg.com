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

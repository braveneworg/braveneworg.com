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
  'about',
  'audit',
  'contact',
]);

export const pagePath = (slug: string): string => (slug === HOME_SLUG ? '/' : `/${slug}`);

export const servicePath = (slug: string): string => `/services/${slug}`;

export const caseStudyPath = (slug: string): string => `/work/${slug}`;

export const townPath = (slug: string): string => `/web-design/${slug}`;

export const postPath = (slug: string): string => `/blog/${slug}`;

/** A collection whose documents each have a public page. */
export type RoutedCollection = 'pages' | 'case-studies' | 'towns' | 'posts' | 'services';

/** The public path of any routed document. */
export const documentPath = (collection: RoutedCollection, slug: string): string => {
  switch (collection) {
    case 'pages':
      return pagePath(slug);
    case 'case-studies':
      return caseStudyPath(slug);
    case 'towns':
      return townPath(slug);
    case 'posts':
      return postPath(slug);
    case 'services':
      return servicePath(slug);
  }
};

/** The pay page for one Audit Request, keyed by its pay token (never its id). */
export const auditPayPath = (payToken: string): string => `/audit/pay/${payToken}`;

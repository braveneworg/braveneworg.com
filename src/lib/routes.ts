/** The `pages` document served at `/`. */
export const HOME_SLUG = 'home';

export const pagePath = (slug: string): string => (slug === HOME_SLUG ? '/' : `/${slug}`);

export const servicePath = (slug: string): string => `/services/${slug}`;

export const caseStudyPath = (slug: string): string => `/work/${slug}`;

export const townPath = (slug: string): string => `/web-design/${slug}`;

export const postPath = (slug: string): string => `/blog/${slug}`;

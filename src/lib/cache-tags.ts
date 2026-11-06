/**
 * One Next.js cache tag per public Payload collection and global. Each tag is
 * the slug it belongs to. Repositories tag their cached reads with these, and
 * the hooks in `src/lib/hooks/revalidate.ts` expire them on change.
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
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

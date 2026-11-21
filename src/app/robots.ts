import type { MetadataRoute } from 'next';

import { absoluteUrl } from '@/lib/seo/metadata';

// The same whether the site is open to search engines or not (`SITE_INDEXABLE`, `src/lib/seo/indexing.ts`).
// While it is closed, the pages and the response headers say `noindex`, and a crawler has to be let in to read
// that: one kept out here could still list the bare address of a page another site links to.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/styleguide'] },
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}

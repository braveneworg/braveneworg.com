import type { MetadataRoute } from 'next';

import { robotsTxt } from '@/lib/seo/indexing';
import { absoluteUrl } from '@/lib/seo/metadata';

// The site's one indexing switch decides (`SITE_INDEXABLE`, `src/lib/seo/indexing.ts`): every crawler kept out
// of every path while the site is closed, and let in, with the sitemap named, once it is open.
export default function robots(): MetadataRoute.Robots {
  return robotsTxt(absoluteUrl('/sitemap.xml'));
}

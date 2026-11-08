import 'server-only';

import { CACHE_TAGS } from '@/lib/cache-tags';

import { createDocumentReader } from './document-reader';

/**
 * Oldest first: the order the business plan lists them. A town page shows its
 * case studies and their images.
 */
export const TownsRepository = createDocumentReader({
  collection: 'towns',
  tags: [CACHE_TAGS.towns, CACHE_TAGS.caseStudies, CACHE_TAGS.media],
  listTags: [CACHE_TAGS.towns],
  depth: 2,
  listDepth: 0,
  sort: 'createdAt',
});

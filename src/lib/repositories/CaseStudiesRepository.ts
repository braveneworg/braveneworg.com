import 'server-only';

import { CACHE_TAGS } from '@/lib/cache-tags';

import { createDocumentReader } from './document-reader';

/** Newest first. A case study shows its testimonials and images. */
export const CaseStudiesRepository = createDocumentReader({
  collection: 'case-studies',
  tags: [CACHE_TAGS.caseStudies, CACHE_TAGS.testimonials, CACHE_TAGS.media],
  listTags: [CACHE_TAGS.caseStudies, CACHE_TAGS.media],
  depth: 2,
  listDepth: 1,
  sort: '-createdAt',
});

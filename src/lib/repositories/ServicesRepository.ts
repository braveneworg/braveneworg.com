import 'server-only';

import { CACHE_TAGS } from '@/lib/cache-tags';

import { createDocumentReader } from './document-reader';

/**
 * In display order. Services have no drafts; draft mode only skips the cache,
 * so a preview never shows a stale price.
 */
export const ServicesRepository = createDocumentReader({
  collection: 'services',
  tags: [CACHE_TAGS.services],
  depth: 1,
  listDepth: 1,
  sort: 'order',
  drafts: false,
});

import 'server-only';

import { CACHE_TAGS } from '@/lib/cache-tags';

import { createDocumentReader } from './document-reader';

/** Newest first. A post shows its categories and images. */
export const PostsRepository = createDocumentReader({
  collection: 'posts',
  tags: [CACHE_TAGS.posts, CACHE_TAGS.categories, CACHE_TAGS.media],
  listTags: [CACHE_TAGS.posts, CACHE_TAGS.categories],
  depth: 1,
  listDepth: 1,
  sort: '-publishedAt',
});

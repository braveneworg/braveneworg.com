/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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

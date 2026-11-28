/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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

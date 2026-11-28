/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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

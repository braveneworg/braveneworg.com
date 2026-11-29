/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { CACHE_TAGS } from '@/lib/cache-tags';

import { createDocumentReader } from './document-reader';

/**
 * In the order they were written, which is the seed's order: NCPS, the flagship, leads the Work page, and each
 * later case study follows as it lands (owner, 2026-11-14). A case study shows its testimonials and images.
 */
export const CaseStudiesRepository = createDocumentReader({
  collection: 'case-studies',
  tags: [CACHE_TAGS.caseStudies, CACHE_TAGS.testimonials, CACHE_TAGS.media],
  listTags: [CACHE_TAGS.caseStudies, CACHE_TAGS.media],
  depth: 2,
  listDepth: 1,
  sort: 'createdAt',
});

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { CACHE_TAGS } from '@/lib/cache-tags';

import { createDocumentReader } from './document-reader';

// A page's blocks embed services, case studies, towns, testimonials and
// images, so a change to any of them must expire the cached page as well.
export const PagesRepository = createDocumentReader({
  collection: 'pages',
  tags: [
    CACHE_TAGS.pages,
    CACHE_TAGS.services,
    CACHE_TAGS.caseStudies,
    CACHE_TAGS.towns,
    CACHE_TAGS.testimonials,
    CACHE_TAGS.media,
  ],
  listTags: [CACHE_TAGS.pages],
  depth: 2,
  // The list only ever names slugs.
  listDepth: 0,
  sort: 'createdAt',
});

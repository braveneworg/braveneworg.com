/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { MetadataRoute } from 'next';

import { robotsTxt } from '@/lib/seo/indexing';
import { absoluteUrl } from '@/lib/seo/metadata';

// The site's one indexing switch decides (`SITE_INDEXABLE`, `src/lib/seo/indexing.ts`): every crawler kept out
// of every path while the site is closed, and let in, with the sitemap named, once it is open.
export default function robots(): MetadataRoute.Robots {
  return robotsTxt(absoluteUrl('/sitemap.xml'));
}

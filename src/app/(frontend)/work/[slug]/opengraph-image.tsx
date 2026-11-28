/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { CaseStudiesRepository } from '@/lib/repositories/CaseStudiesRepository';
import { OG_SIZE } from '@/lib/seo/og-card';
import { OG_CONTENT_TYPE, ogImageRoute } from '@/lib/seo/og-route';

export const alt = 'A Brave New Org, LLC case study';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default ogImageRoute(
  CaseStudiesRepository,
  ({ slug }: { slug: string }) => slug,
  (caseStudy) => ({
    eyebrow: 'Case study',
    title: caseStudy?.title,
  })
);

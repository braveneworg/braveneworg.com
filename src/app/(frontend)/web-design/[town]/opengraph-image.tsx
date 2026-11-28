/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { TownsRepository } from '@/lib/repositories/TownsRepository';
import { OG_SIZE } from '@/lib/seo/og-card';
import { OG_CONTENT_TYPE, ogImageRoute } from '@/lib/seo/og-route';

export const alt = 'Web design for a Triangle town';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default ogImageRoute(
  TownsRepository,
  ({ town }: { town: string }) => town,
  (town) => ({
    eyebrow: town ? `Web design in ${town.name}` : 'Web design',
    title: town?.headline,
  })
);

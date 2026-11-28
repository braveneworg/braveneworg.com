/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Metadata, ResolvingMetadata } from 'next';

import { HOME_SLUG, pagePath } from '@/lib/routes';
import type { Page } from '@/payload-types';

import { buildMetadata, parentCard, SITE_TITLE } from './metadata';

const heroSubheading = (layout: Page['layout']): string | undefined =>
  layout.flatMap((block) => (block.blockType === 'hero' && block.subheading ? [block.subheading] : []))[0];

/**
 * Metadata for a `pages` document. "Home" is only the admin label, so the home
 * page takes the site's title: the business name and what it does, where. No page has a card of its own,
 * so each carries its parent's: the site card.
 */
export const pageMetadata = async ({ slug, title, meta, layout }: Page, parent: ResolvingMetadata): Promise<Metadata> =>
  buildMetadata({
    meta,
    title: slug === HOME_SLUG ? { absolute: SITE_TITLE } : title,
    description: heroSubheading(layout),
    path: pagePath(slug),
    card: await parentCard(parent),
  });

import type { Metadata } from 'next';

import { HOME_SLUG, pagePath } from '@/lib/routes';
import type { Page } from '@/payload-types';

import { buildMetadata, SITE_NAME } from './metadata';

const heroSubheading = (layout: Page['layout']): string | undefined =>
  layout.flatMap((block) => (block.blockType === 'hero' && block.subheading ? [block.subheading] : []))[0];

/**
 * Metadata for a `pages` document. "Home" is only the admin label, so the home
 * page is titled with the business name alone.
 */
export const pageMetadata = ({ slug, title, meta, layout }: Page): Metadata =>
  buildMetadata({
    meta,
    title: slug === HOME_SLUG ? { absolute: SITE_NAME } : title,
    description: heroSubheading(layout),
    path: pagePath(slug),
  });

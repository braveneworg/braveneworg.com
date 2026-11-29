/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ImageResponse } from 'next/og';

import type { ReadOptions } from '@/lib/repositories/payload-client';

import { SITE_NAME } from './metadata';
import { renderOgImage } from './og-image';

export const OG_CONTENT_TYPE = 'image/png';

interface SlugReader<TDoc> {
  findBySlug: (slug: string, options?: ReadOptions) => Promise<TDoc | null>;
}

export interface OgCopy {
  /** The section, e.g. "Services" or "Case study". */
  eyebrow: string;
  /** The headline; the site name when there is none. */
  title?: string | null;
}

interface OgRouteProps<TParams> {
  params: Promise<TParams>;
}

/**
 * The default export of an `opengraph-image.tsx` next to a detail page: reads
 * the published document the route names and draws its card. A crawler, not
 * a person, fetches a card, so a wrong slug gets the site's own card rather
 * than a 404.
 */
export const ogImageRoute =
  <TDoc, TParams extends object>(
    reader: SlugReader<TDoc>,
    slugOf: (params: TParams) => string,
    describe: (doc: TDoc | null) => OgCopy
  ) =>
  async ({ params }: OgRouteProps<TParams>): Promise<ImageResponse> => {
    const doc = await reader.findBySlug(slugOf(await params));
    const { eyebrow, title } = describe(doc);

    return renderOgImage(eyebrow, title ?? SITE_NAME);
  };

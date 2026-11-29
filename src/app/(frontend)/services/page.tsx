/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Metadata, ResolvingMetadata } from 'next';

import { RenderBlocks } from '@/components/blocks/render-blocks';
import { PageJsonLd } from '@/components/seo/page-json-ld';
import { AddOns } from '@/components/services/add-ons';
import { loadDocument } from '@/lib/load-document';
import { getNonce } from '@/lib/nonce';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { pageMetadata } from '@/lib/seo/page-metadata';
import type { Page } from '@/payload-types';

export async function generateMetadata(_props: PageProps<'/services'>, parent: ResolvingMetadata): Promise<Metadata> {
  return pageMetadata(await loadDocument(PagesRepository, 'services'), parent);
}

/**
 * Where the add-ons go in the layout: right after the packages. A quote
 * band straight after the packages stays flush under their paper band
 * (owner, 2026-11-22), so the add-ons follow the band. With no packages
 * block in the layout, they close the page.
 */
const addOnsAt = (layout: Page['layout']): number => {
  const packagesAt = layout.findIndex(({ blockType }) => blockType === 'packagesGrid');

  if (packagesAt === -1) {
    return layout.length;
  }

  return layout[packagesAt + 1]?.blockType === 'quoteBand' ? packagesAt + 2 : packagesAt + 1;
};

export default async function ServicesPage() {
  const [page, pricing, nonce] = await Promise.all([
    loadDocument(PagesRepository, 'services'),
    GlobalsRepository.pricing(),
    getNonce(),
  ]);

  const splitAt = addOnsAt(page.layout);

  return (
    <>
      <PageJsonLd page={page} nonce={nonce} />
      <RenderBlocks blocks={page.layout.slice(0, splitAt)} />
      <AddOns addOns={pricing.addOns} />
      <RenderBlocks blocks={page.layout.slice(splitAt)} />
    </>
  );
}

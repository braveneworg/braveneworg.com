/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Metadata, ResolvingMetadata } from 'next';

import { RenderBlocks } from '@/components/blocks/render-blocks';
import { PageJsonLd } from '@/components/seo/page-json-ld';
import { loadDocument } from '@/lib/load-document';
import { getNonce } from '@/lib/nonce';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { HOME_SLUG } from '@/lib/routes';
import { pageMetadata } from '@/lib/seo/page-metadata';

export async function generateMetadata(_props: PageProps<'/'>, parent: ResolvingMetadata): Promise<Metadata> {
  return pageMetadata(await loadDocument(PagesRepository, HOME_SLUG), parent);
}

export default async function Home() {
  const [page, nonce] = await Promise.all([loadDocument(PagesRepository, HOME_SLUG), getNonce()]);

  return (
    <>
      <PageJsonLd page={page} nonce={nonce} />
      <RenderBlocks blocks={page.layout} landing />
    </>
  );
}

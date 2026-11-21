import type { Metadata, ResolvingMetadata } from 'next';

import { RenderBlocks } from '@/components/blocks/render-blocks';
import { PageJsonLd } from '@/components/seo/page-json-ld';
import { AddOns } from '@/components/services/add-ons';
import { loadDocument } from '@/lib/load-document';
import { getNonce } from '@/lib/nonce';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { pageMetadata } from '@/lib/seo/page-metadata';

export async function generateMetadata(_props: PageProps<'/services'>, parent: ResolvingMetadata): Promise<Metadata> {
  return pageMetadata(await loadDocument(PagesRepository, 'services'), parent);
}

export default async function ServicesPage() {
  const [page, pricing, nonce] = await Promise.all([
    loadDocument(PagesRepository, 'services'),
    GlobalsRepository.pricing(),
    getNonce(),
  ]);

  // The add-ons sit right after the packages; with no packages block in the
  // layout, they close the page.
  const packagesAt = page.layout.findIndex(({ blockType }) => blockType === 'packagesGrid');
  const splitAt = packagesAt === -1 ? page.layout.length : packagesAt + 1;

  return (
    <>
      <PageJsonLd page={page} nonce={nonce} />
      <RenderBlocks blocks={page.layout.slice(0, splitAt)} />
      <AddOns addOns={pricing.addOns} />
      <RenderBlocks blocks={page.layout.slice(splitAt)} />
    </>
  );
}

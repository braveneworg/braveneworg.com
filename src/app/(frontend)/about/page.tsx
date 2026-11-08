import type { Metadata } from 'next';

import { RenderBlocks } from '@/components/blocks/render-blocks';
import { PageJsonLd } from '@/components/seo/page-json-ld';
import { Container } from '@/components/ui/container';
import { ImagePlaceholder } from '@/components/ui/image-placeholder';
import { loadDocument } from '@/lib/load-document';
import { getNonce } from '@/lib/nonce';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { pageMetadata } from '@/lib/seo/page-metadata';

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await loadDocument(PagesRepository, 'about'));
}

export default async function AboutPage() {
  const [page, nonce] = await Promise.all([loadDocument(PagesRepository, 'about'), getNonce()]);
  const splitAt = page.layout.findIndex(({ blockType }) => blockType === 'hero') + 1;

  return (
    <>
      <PageJsonLd page={page} nonce={nonce} />
      <RenderBlocks blocks={page.layout.slice(0, splitAt)} />
      <Container className="pt-9 md:pt-18">
        {/* TODO: headshot pending from the owner. */}
        <ImagePlaceholder label="Headshot" aspect="portrait" className="max-w-xs" />
      </Container>
      <RenderBlocks blocks={page.layout.slice(splitAt)} />
    </>
  );
}

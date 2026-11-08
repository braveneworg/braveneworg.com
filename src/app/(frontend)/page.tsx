import type { Metadata } from 'next';

import { RenderBlocks } from '@/components/blocks/render-blocks';
import { PageJsonLd } from '@/components/seo/page-json-ld';
import { loadPage } from '@/lib/load-page';
import { getNonce } from '@/lib/nonce';
import { HOME_SLUG } from '@/lib/routes';
import { pageMetadata } from '@/lib/seo/page-metadata';

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await loadPage(HOME_SLUG));
}

export default async function Home() {
  const [page, nonce] = await Promise.all([loadPage(HOME_SLUG), getNonce()]);

  return (
    <>
      <PageJsonLd page={page} nonce={nonce} />
      <RenderBlocks blocks={page.layout} landing />
    </>
  );
}

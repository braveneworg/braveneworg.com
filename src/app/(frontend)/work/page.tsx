import type { Metadata, ResolvingMetadata } from 'next';

import { RenderBlocks } from '@/components/blocks/render-blocks';
import { PageJsonLd } from '@/components/seo/page-json-ld';
import { CaseStudyList } from '@/components/work/case-study-list';
import { loadDocument } from '@/lib/load-document';
import { getNonce } from '@/lib/nonce';
import { CaseStudiesRepository } from '@/lib/repositories/CaseStudiesRepository';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { pageMetadata } from '@/lib/seo/page-metadata';

export async function generateMetadata(_props: PageProps<'/work'>, parent: ResolvingMetadata): Promise<Metadata> {
  return pageMetadata(await loadDocument(PagesRepository, 'work'), parent);
}

export default async function WorkPage() {
  const [page, caseStudies, nonce] = await Promise.all([
    loadDocument(PagesRepository, 'work'),
    CaseStudiesRepository.list(),
    getNonce(),
  ]);

  // The list follows the hero; the rest of the CMS layout comes after it.
  const splitAt = page.layout.findIndex(({ blockType }) => blockType === 'hero') + 1;

  return (
    <>
      <PageJsonLd page={page} nonce={nonce} />
      <RenderBlocks blocks={page.layout.slice(0, splitAt)} />
      <CaseStudyList caseStudies={caseStudies} />
      <RenderBlocks blocks={page.layout.slice(splitAt)} />
    </>
  );
}

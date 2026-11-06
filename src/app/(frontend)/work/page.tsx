import { RenderBlocks } from '@/components/blocks/render-blocks';
import { CaseStudyList } from '@/components/work/case-study-list';
import { loadPage } from '@/lib/load-page';
import { CaseStudiesRepository } from '@/lib/repositories/CaseStudiesRepository';

export default async function WorkPage() {
  const [page, caseStudies] = await Promise.all([loadPage('work'), CaseStudiesRepository.list()]);

  // The list follows the hero; the rest of the CMS layout comes after it.
  const splitAt = page.layout.findIndex(({ blockType }) => blockType === 'hero') + 1;

  return (
    <>
      <RenderBlocks blocks={page.layout.slice(0, splitAt)} />
      <CaseStudyList caseStudies={caseStudies} />
      <RenderBlocks blocks={page.layout.slice(splitAt)} />
    </>
  );
}

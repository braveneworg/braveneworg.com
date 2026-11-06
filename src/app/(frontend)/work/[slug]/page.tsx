import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import { CaseStudyDetail } from '@/components/work/case-study-detail';
import { CaseStudiesRepository } from '@/lib/repositories/CaseStudiesRepository';
import { staticParams } from '@/lib/static-params';

export async function generateStaticParams() {
  const caseStudies = await CaseStudiesRepository.list();

  return staticParams(
    'slug',
    caseStudies.map(({ slug }) => slug)
  );
}

export default async function CaseStudyPage({ params }: PageProps<'/work/[slug]'>) {
  const [{ slug }, { isEnabled: draft }] = await Promise.all([params, draftMode()]);
  const caseStudy = await CaseStudiesRepository.findBySlug(slug, { draft });

  if (!caseStudy) {
    notFound();
  }

  return <CaseStudyDetail caseStudy={caseStudy} />;
}

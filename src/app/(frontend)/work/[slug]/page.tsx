import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import type { Metadata } from 'next';

import { JsonLd } from '@/components/seo/json-ld';
import { CaseStudyDetail } from '@/components/work/case-study-detail';
import { getNonce } from '@/lib/nonce';
import { CaseStudiesRepository } from '@/lib/repositories/CaseStudiesRepository';
import { caseStudyPath } from '@/lib/routes';
import { breadcrumbList } from '@/lib/seo/json-ld';
import { buildMetadata } from '@/lib/seo/metadata';
import { staticParams } from '@/lib/static-params';
import type { CaseStudy } from '@/payload-types';

export async function generateStaticParams() {
  const caseStudies = await CaseStudiesRepository.list();

  return staticParams(
    'slug',
    caseStudies.map(({ slug }) => slug)
  );
}

const loadCaseStudy = async (params: PageProps<'/work/[slug]'>['params']): Promise<CaseStudy> => {
  const [{ slug }, { isEnabled: draft }] = await Promise.all([params, draftMode()]);
  const caseStudy = await CaseStudiesRepository.findBySlug(slug, { draft });

  if (!caseStudy) {
    notFound();
  }

  return caseStudy;
};

export async function generateMetadata({ params }: PageProps<'/work/[slug]'>): Promise<Metadata> {
  const { meta, title, summary, slug } = await loadCaseStudy(params);

  return buildMetadata({ meta, title, description: summary, path: caseStudyPath(slug) });
}

export default async function CaseStudyPage({ params }: PageProps<'/work/[slug]'>) {
  const [caseStudy, nonce] = await Promise.all([loadCaseStudy(params), getNonce()]);
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Work', path: '/work' },
    { name: caseStudy.title, path: caseStudyPath(caseStudy.slug) },
  ];

  return (
    <>
      <JsonLd data={breadcrumbList(crumbs)} nonce={nonce} />
      <CaseStudyDetail caseStudy={caseStudy} />
    </>
  );
}

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Metadata } from 'next';

import { JsonLd } from '@/components/seo/json-ld';
import { CaseStudyDetail } from '@/components/work/case-study-detail';
import { loadDocument } from '@/lib/load-document';
import { getNonce } from '@/lib/nonce';
import { CaseStudiesRepository } from '@/lib/repositories/CaseStudiesRepository';
import { caseStudyPath } from '@/lib/routes';
import { breadcrumbList } from '@/lib/seo/json-ld';
import { buildMetadata } from '@/lib/seo/metadata';
import { staticParams } from '@/lib/static-params';

export async function generateStaticParams() {
  const caseStudies = await CaseStudiesRepository.list();

  return staticParams(
    'slug',
    caseStudies.map(({ slug }) => slug)
  );
}

export async function generateMetadata({ params }: PageProps<'/work/[slug]'>): Promise<Metadata> {
  const { meta, title, summary, slug } = await loadDocument(CaseStudiesRepository, (await params).slug);

  return buildMetadata({ meta, title, description: summary, path: caseStudyPath(slug) });
}

export default async function CaseStudyPage({ params }: PageProps<'/work/[slug]'>) {
  const [caseStudy, nonce] = await Promise.all([loadDocument(CaseStudiesRepository, (await params).slug), getNonce()]);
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

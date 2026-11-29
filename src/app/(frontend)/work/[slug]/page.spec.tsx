/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import { render, screen } from '@testing-library/react';

import { exampleCaseStudies } from '@/components/blocks/example-docs';
import { CaseStudiesRepository } from '@/lib/repositories/CaseStudiesRepository';
import type { CaseStudy } from '@/payload-types';

import CaseStudyPage, { generateMetadata, generateStaticParams } from './page';

const jsonLdTypes = (): string[] =>
  [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((script) =>
    [JSON.parse(script.textContent ?? '[]')].flat().map((node: { '@type': string }) => node['@type'])
  );

vi.mock('@/lib/repositories/CaseStudiesRepository', () => ({
  CaseStudiesRepository: { list: vi.fn(), findBySlug: vi.fn() },
}));

const NCPS = exampleCaseStudies[0] as CaseStudy;

const propsFor = (slug: string): PageProps<'/work/[slug]'> =>
  ({ params: Promise.resolve({ slug }), searchParams: Promise.resolve({}) }) as PageProps<'/work/[slug]'>;

describe('Case study page', () => {
  it('prebuilds one page per case study', async () => {
    vi.mocked(CaseStudiesRepository.list).mockResolvedValue([NCPS]);

    expect(await generateStaticParams()).toEqual([{ slug: 'north-carolina-pro-services' }]);
  });

  it('shows the case study', async () => {
    vi.mocked(CaseStudiesRepository.findBySlug).mockResolvedValue(NCPS);

    render(await CaseStudyPage(propsFor('north-carolina-pro-services')));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('North Carolina Pro Services');
  });

  it('reads the draft in draft mode', async () => {
    vi.mocked(draftMode).mockResolvedValueOnce({ isEnabled: true, enable: vi.fn(), disable: vi.fn() });
    vi.mocked(CaseStudiesRepository.findBySlug).mockResolvedValue(NCPS);

    await CaseStudyPage(propsFor('north-carolina-pro-services'));

    expect(CaseStudiesRepository.findBySlug).toHaveBeenCalledWith('north-carolina-pro-services', { draft: true });
  });

  it('is a 404 for an unknown case study', async () => {
    vi.mocked(CaseStudiesRepository.findBySlug).mockResolvedValue(null);
    vi.mocked(notFound).mockImplementationOnce(() => {
      throw new Error('NEXT_NOT_FOUND');
    });

    await expect(CaseStudyPage(propsFor('nope'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('is titled by the case study and described by its search description', async () => {
    vi.mocked(CaseStudiesRepository.findBySlug).mockResolvedValue(NCPS);

    expect(await generateMetadata(propsFor('north-carolina-pro-services'))).toMatchObject({
      title: 'North Carolina Pro Services',
      description: NCPS.meta?.description,
    });
  });

  it('is described by its summary when it has no search description', async () => {
    vi.mocked(CaseStudiesRepository.findBySlug).mockResolvedValue({ ...NCPS, meta: undefined });

    expect((await generateMetadata(propsFor('north-carolina-pro-services'))).description).toBe(NCPS.summary);
  });

  it('carries breadcrumb structured data', async () => {
    vi.mocked(CaseStudiesRepository.findBySlug).mockResolvedValue(NCPS);

    render(await CaseStudyPage(propsFor('north-carolina-pro-services')));

    expect(jsonLdTypes()).toEqual(['BreadcrumbList']);
  });
});

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import { render, screen } from '@testing-library/react';

import { exampleServices } from '@/components/blocks/example-docs';
import { ServicesRepository } from '@/lib/repositories/ServicesRepository';

import ServicePage, { generateMetadata, generateStaticParams } from './page';

const jsonLdTypes = (): string[] =>
  [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((script) =>
    [JSON.parse(script.textContent ?? '[]')].flat().map((node: { '@type': string }) => node['@type'])
  );

vi.mock('@/lib/repositories/ServicesRepository', () => ({
  ServicesRepository: { list: vi.fn(), findBySlug: vi.fn() },
}));

const propsFor = (slug: string): PageProps<'/services/[slug]'> =>
  ({ params: Promise.resolve({ slug }), searchParams: Promise.resolve({}) }) as PageProps<'/services/[slug]'>;

const LAUNCH = exampleServices[1];

describe('Service page', () => {
  it('prebuilds one page per service', async () => {
    vi.mocked(ServicesRepository.list).mockResolvedValue(exampleServices);

    expect(await generateStaticParams()).toEqual(exampleServices.map(({ slug }) => ({ slug })));
  });

  it('shows the service as the page h1 with its price and timeline on one line', async () => {
    vi.mocked(ServicesRepository.findBySlug).mockResolvedValue(LAUNCH);

    render(await ServicePage(propsFor('launch-site')));

    expect([
      screen.getByRole('heading', { level: 1 }).textContent,
      screen.getByText('from $4,500 · 3 weeks').tagName,
    ]).toEqual(['Launch Site', 'P']);
  });

  it('lists what is included', async () => {
    vi.mocked(ServicesRepository.findBySlug).mockResolvedValue(LAUNCH);

    render(await ServicePage(propsFor('launch-site')));

    expect(screen.getByRole('list', { name: "What's included" })).toHaveTextContent('Google Business Profile setup');
  });

  it('reads the draft in draft mode', async () => {
    vi.mocked(draftMode).mockResolvedValueOnce({ isEnabled: true, enable: vi.fn(), disable: vi.fn() });
    vi.mocked(ServicesRepository.findBySlug).mockResolvedValue(LAUNCH);

    await ServicePage(propsFor('launch-site'));

    expect(ServicesRepository.findBySlug).toHaveBeenCalledWith('launch-site', { draft: true });
  });

  it('is a 404 for an unknown service', async () => {
    vi.mocked(ServicesRepository.findBySlug).mockResolvedValue(null);
    vi.mocked(notFound).mockImplementationOnce(() => {
      throw new Error('NEXT_NOT_FOUND');
    });

    await expect(ServicePage(propsFor('nope'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  // The search title adds the words people look for to the package's own name.
  it('is titled by its search title and described by the service, at its canonical URL', async () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');
    vi.mocked(ServicesRepository.findBySlug).mockResolvedValue(LAUNCH);

    expect(await generateMetadata(propsFor('launch-site'))).toMatchObject({
      title: 'Launch Site: small business website',
      description: LAUNCH?.summary,
      alternates: { canonical: 'https://braveneworg.test/services/launch-site' },
    });
  });

  it('carries Service and breadcrumb structured data', async () => {
    vi.mocked(ServicesRepository.findBySlug).mockResolvedValue(LAUNCH);

    render(await ServicePage(propsFor('launch-site')));

    expect(jsonLdTypes()).toEqual(['Service', 'BreadcrumbList']);
  });
});

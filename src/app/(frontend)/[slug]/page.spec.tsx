/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { notFound } from 'next/navigation';

import { render, screen } from '@testing-library/react';
import type { ResolvingMetadata } from 'next';

import { PagesRepository } from '@/lib/repositories/PagesRepository';

import CmsPage, { generateMetadata, generateStaticParams } from './page';

vi.mock('@/lib/repositories/PagesRepository', () => ({
  PagesRepository: { listSlugs: vi.fn(), findBySlug: vi.fn() },
}));

const propsFor = (slug: string): PageProps<'/[slug]'> =>
  ({ params: Promise.resolve({ slug }), searchParams: Promise.resolve({}) }) as PageProps<'/[slug]'>;

// The metadata the segments above resolved, the site card in it.
const SITE_CARD = [{ url: 'https://braveneworg.test/opengraph-image.png', width: 1200, height: 630 }];
const PARENT = Promise.resolve({ openGraph: { images: SITE_CARD } }) as unknown as ResolvingMetadata;

describe('CMS page', () => {
  it('prebuilds every page that has no route of its own', async () => {
    vi.mocked(PagesRepository.listSlugs).mockResolvedValue(['home', 'services', 'work', 'about', 'audit', 'privacy']);

    expect(await generateStaticParams()).toEqual([{ slug: 'about' }, { slug: 'privacy' }]);
  });

  it('renders the page for its slug', async () => {
    vi.mocked(PagesRepository.findBySlug).mockResolvedValue({
      id: 'p6',
      slug: 'privacy',
      title: 'Privacy',
      layout: [{ id: 'b1', blockType: 'hero', heading: 'Privacy' }],
      updatedAt: '',
      createdAt: '',
    });

    render(await CmsPage(propsFor('privacy')));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Privacy');
  });

  // `/home` would otherwise be a second copy of `/`, and `/services` already
  // has its own route; neither should be reachable here.
  it('is a 404 for a slug that has a route of its own', async () => {
    vi.mocked(notFound).mockImplementationOnce(() => {
      throw new Error('NEXT_NOT_FOUND');
    });

    await expect(CmsPage(propsFor('home'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('is titled from the CMS page', async () => {
    vi.mocked(PagesRepository.findBySlug).mockResolvedValue({
      id: 'p6',
      slug: 'privacy',
      title: 'Privacy',
      layout: [{ id: 'b1', blockType: 'hero', heading: 'Privacy' }],
      updatedAt: '',
      createdAt: '',
    });

    expect((await generateMetadata(propsFor('privacy'), PARENT)).title).toBe('Privacy');
  });

  // A page's own `openGraph` replaces the layout's, so the page carries the card on.
  it('shows the site card on a shared link', async () => {
    vi.mocked(PagesRepository.findBySlug).mockResolvedValue({
      id: 'p6',
      slug: 'privacy',
      title: 'Privacy',
      layout: [{ id: 'b1', blockType: 'hero', heading: 'Privacy' }],
      updatedAt: '',
      createdAt: '',
    });

    expect((await generateMetadata(propsFor('privacy'), PARENT)).openGraph).toMatchObject({ images: SITE_CARD });
  });
});

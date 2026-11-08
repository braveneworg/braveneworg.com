import { notFound } from 'next/navigation';

import { render, screen } from '@testing-library/react';

import { loadPage } from '@/lib/load-page';
import { PagesRepository } from '@/lib/repositories/PagesRepository';

import CmsPage, { generateMetadata, generateStaticParams } from './page';

vi.mock('@/lib/load-page', () => ({ loadPage: vi.fn() }));
vi.mock('@/lib/repositories/PagesRepository', () => ({ PagesRepository: { listSlugs: vi.fn() } }));

const propsFor = (slug: string): PageProps<'/[slug]'> =>
  ({ params: Promise.resolve({ slug }), searchParams: Promise.resolve({}) }) as PageProps<'/[slug]'>;

describe('CMS page', () => {
  it('prebuilds every page that has no route of its own', async () => {
    vi.mocked(PagesRepository.listSlugs).mockResolvedValue(['home', 'services', 'work', 'about', 'audit', 'privacy']);

    expect(await generateStaticParams()).toEqual([{ slug: 'about' }, { slug: 'privacy' }]);
  });

  it('renders the page for its slug', async () => {
    vi.mocked(loadPage).mockResolvedValue({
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
    vi.mocked(loadPage).mockResolvedValue({
      id: 'p6',
      slug: 'privacy',
      title: 'Privacy',
      layout: [{ id: 'b1', blockType: 'hero', heading: 'Privacy' }],
      updatedAt: '',
      createdAt: '',
    });

    expect((await generateMetadata(propsFor('privacy'))).title).toBe('Privacy');
  });
});

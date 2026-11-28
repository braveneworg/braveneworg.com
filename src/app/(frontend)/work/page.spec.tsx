/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen, within } from '@testing-library/react';
import type { ResolvingMetadata } from 'next';

import { exampleCaseStudies } from '@/components/blocks/example-docs';
import { CaseStudiesRepository } from '@/lib/repositories/CaseStudiesRepository';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { paragraphs } from '@/seed/lexical';

import WorkPage, { generateMetadata } from './page';

vi.mock('@/lib/repositories/PagesRepository', () => ({ PagesRepository: { findBySlug: vi.fn() } }));
vi.mock('@/lib/repositories/CaseStudiesRepository', () => ({ CaseStudiesRepository: { list: vi.fn() } }));

const WORK_PAGE = {
  id: 'p3',
  slug: 'work',
  title: 'Work',
  layout: [
    { id: 'b1', blockType: 'hero' as const, heading: 'Work' },
    { id: 'b2', blockType: 'richText' as const, content: paragraphs('We have built harder things than that.') },
  ],
  updatedAt: '',
  createdAt: '',
};

// What Next hands `generateMetadata`: the route's props, then the metadata
// the segments above resolved, the site card in it.
const SITE_CARD = [{ url: 'https://braveneworg.test/opengraph-image.png', width: 1200, height: 630 }];
const PROPS = { params: Promise.resolve({}), searchParams: Promise.resolve({}) } as PageProps<'/work'>;
const PARENT = Promise.resolve({ openGraph: { images: SITE_CARD } }) as unknown as ResolvingMetadata;

describe('Work page', () => {
  beforeEach(() => {
    vi.mocked(PagesRepository.findBySlug).mockResolvedValue(WORK_PAGE);
    vi.mocked(CaseStudiesRepository.list).mockResolvedValue(exampleCaseStudies);
  });

  it('renders the work page from the CMS', async () => {
    render(await WorkPage());

    expect(PagesRepository.findBySlug).toHaveBeenCalledWith('work', { draft: false });
  });

  it('links every published case study', async () => {
    render(await WorkPage());

    const list = screen.getByRole('region', { name: 'Case studies' });

    expect(within(list).getByRole('link', { name: 'North Carolina Pro Services' })).toHaveAttribute(
      'href',
      '/work/north-carolina-pro-services'
    );
  });

  it('lists the case studies right after the hero, ahead of the rest of the layout', async () => {
    render(await WorkPage());

    const order = [
      screen.getByRole('heading', { level: 1 }),
      screen.getByRole('heading', { level: 2, name: 'Case studies' }),
      screen.getByText('We have built harder things than that.'),
    ];

    expect(
      order.every(
        (node, index) =>
          index === 0 || Boolean(order[index - 1]?.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)
      )
    ).toBe(true);
  });

  it('says so when there are no case studies yet', async () => {
    vi.mocked(CaseStudiesRepository.list).mockResolvedValueOnce([]);

    render(await WorkPage());

    expect(screen.getByRole('region', { name: 'Case studies' })).toHaveTextContent('Case studies are on their way.');
  });

  it('is titled from the CMS page', async () => {
    expect((await generateMetadata(PROPS, PARENT)).title).toBe('Work');
  });

  // A page's own `openGraph` replaces the layout's, so the page carries the card on.
  it('shows the site card on a shared link', async () => {
    expect((await generateMetadata(PROPS, PARENT)).openGraph).toMatchObject({ images: SITE_CARD });
  });
});

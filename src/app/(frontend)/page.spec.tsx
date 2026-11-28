/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';
import type { ResolvingMetadata } from 'next';

import { heroExample } from '@/components/blocks/hero.example';
import { PagesRepository } from '@/lib/repositories/PagesRepository';

import Home, { generateMetadata } from './page';

vi.mock('@/lib/repositories/PagesRepository', () => ({ PagesRepository: { findBySlug: vi.fn() } }));

// What Next hands `generateMetadata`: the route's props, then the metadata
// the segments above resolved, the site card in it.
const SITE_CARD = [{ url: 'https://braveneworg.test/opengraph-image.png', width: 1200, height: 630 }];
const PROPS = { params: Promise.resolve({}), searchParams: Promise.resolve({}) } as PageProps<'/'>;
const PARENT = Promise.resolve({ openGraph: { images: SITE_CARD } }) as unknown as ResolvingMetadata;

describe('Home page', () => {
  beforeEach(() => {
    vi.mocked(PagesRepository.findBySlug).mockResolvedValue({
      id: 'p1',
      slug: 'home',
      title: 'Home',
      layout: [{ ...heroExample, id: 'b1' }],
      updatedAt: '',
      createdAt: '',
    });
  });

  it('loads the pages document with the home slug', async () => {
    render(await Home());

    expect(PagesRepository.findBySlug).toHaveBeenCalledWith('home', { draft: false });
  });

  it('renders its layout, led by the plan headline', async () => {
    render(await Home());

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Websites that bring Triangle service businesses more calls.'
    );
  });

  it('is the landing page, so its hero spotlights the headline and lede', async () => {
    render(await Home());

    expect(screen.getByRole('heading', { level: 1 }).parentElement?.className).toContain('before:inset-[-50%]');
  });

  it('leads with the audit CTA', async () => {
    render(await Home());

    expect(screen.getByRole('link', { name: 'Request a website audit' })).toHaveAttribute('href', '/audit');
  });

  it('is titled with the business name and what it does, where', async () => {
    expect((await generateMetadata(PROPS, PARENT)).title).toEqual({
      absolute: 'Brave New Org, LLC | Web design in the Triangle, NC',
    });
  });

  // A page's own `openGraph` replaces the layout's, so the page carries the card on.
  it('shows the site card on a shared link', async () => {
    expect((await generateMetadata(PROPS, PARENT)).openGraph).toMatchObject({ images: SITE_CARD });
  });
});

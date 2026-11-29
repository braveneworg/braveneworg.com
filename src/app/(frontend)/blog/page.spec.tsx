/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen, within } from '@testing-library/react';
import type { ResolvingMetadata } from 'next';

import { examplePosts } from '@/components/blog/example-posts';
import { PostsRepository } from '@/lib/repositories/PostsRepository';

import BlogPage, { generateMetadata } from './page';

vi.mock('@/lib/repositories/PostsRepository', () => ({ PostsRepository: { list: vi.fn() } }));

// What Next hands `generateMetadata`: the route's props, then the metadata
// the segments above resolved, the site card in it.
const SITE_CARD = [{ url: 'https://braveneworg.test/opengraph-image.png', width: 1200, height: 630 }];
const PROPS = { params: Promise.resolve({}), searchParams: Promise.resolve({}) } as PageProps<'/blog'>;
const PARENT = Promise.resolve({ openGraph: { images: SITE_CARD } }) as unknown as ResolvingMetadata;

describe('Blog page', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is titled Blog', async () => {
    expect((await generateMetadata(PROPS, PARENT)).title).toBe('Blog');
  });

  it('says in a search result what the articles are and who they are for', async () => {
    expect((await generateMetadata(PROPS, PARENT)).description).toBe(
      'Short articles for owners of local service businesses: what makes a website win or lose customers, in plain language.'
    );
  });

  // A feed reader finds the feed from the page that lists the posts.
  it('names its own URL as canonical and points to the RSS feed', async () => {
    expect((await generateMetadata(PROPS, PARENT)).alternates).toEqual({
      canonical: 'https://braveneworg.test/blog',
      types: { 'application/rss+xml': 'https://braveneworg.test/blog/feed.xml' },
    });
  });

  // A page's own `openGraph` replaces the layout's, so the page carries the card on.
  it('shows the site card on a shared link', async () => {
    expect((await generateMetadata(PROPS, PARENT)).openGraph).toMatchObject({ images: SITE_CARD });
  });

  it('is headed Blog', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Blog');
  });

  // The same band as every other inner page: the accent glow, the signal rings, and the white wedge that ends it
  // on a diagonal, clipped at the sides so the headline's spotlight never widens the page.
  it('ends the band on the angled edge, with the glow and the rings of the other heroes', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(screen.getByRole('heading', { level: 1 }).closest('section')).toHaveClass(
      'band-glow',
      'band-rings',
      'band-wedge',
      'overflow-x-clip'
    );
  });

  // The soft white oval the other inner pages put behind their headline.
  it('puts the spot behind the headline', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(screen.getByRole('heading', { level: 1 }).parentElement?.className).toContain('before:bg-[radial-gradient(');
  });

  // The list is the page's content: nothing hangs from the band, so it leaves no white for a phone below itself.
  it('hangs nothing from the band', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(screen.getByRole('heading', { level: 1 }).closest('section')).not.toHaveAttribute('data-hang');
  });

  it('links every published post, newest first', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'Why your site loses customers on a phone',
      'What a $5,000 website should include',
    ]);
  });

  // Owner rule (2026-11-15): a heading that is a link is blue, underlined only under the pointer, and ends in an arrow.
  it('draws each title as a heading link: blue, underlined only under the pointer', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => within(heading).getByRole('link').classList)
        .map((classList) => [
          classList.contains('text-accent'),
          classList.contains('underline'),
          classList.contains('hover:underline'),
        ])
    ).toEqual(Array.from({ length: 2 }, () => [true, false, true]));
  });

  it('closes each title link with an arrow', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.querySelector('a svg.lucide-arrow-right') !== null)
    ).toEqual([true, true]);
  });

  it('dates each post', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(screen.getByText('November 5, 2026')).toHaveAttribute('datetime', '2026-11-05T15:00:00.000Z');
  });

  it('names who wrote each post beneath its date', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(
      screen
        .getAllByRole('listitem')
        .map((item) => [...item.querySelectorAll('time, time + p')].map((line) => line.textContent))
    ).toEqual([
      ['November 5, 2026', 'by Sample Writer'],
      ['October 1, 2026', 'by Second Writer'],
    ]);
  });

  it('says so when there are no posts yet', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue([]);

    render(await BlogPage());

    expect(screen.getByText('No articles yet.')).toBeInTheDocument();
  });
});

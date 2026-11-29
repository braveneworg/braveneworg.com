/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import { render, screen } from '@testing-library/react';

import { examplePosts } from '@/components/blog/example-posts';
import { PostsRepository } from '@/lib/repositories/PostsRepository';
import type { Post } from '@/payload-types';

import PostPage, { generateMetadata, generateStaticParams } from './page';

const jsonLdTypes = (): string[] =>
  [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((script) =>
    [JSON.parse(script.textContent ?? '[]')].flat().map((node: { '@type': string }) => node['@type'])
  );

vi.mock('@/lib/repositories/PostsRepository', () => ({ PostsRepository: { list: vi.fn(), findBySlug: vi.fn() } }));

const POST = examplePosts[0] as Post;

const propsFor = (slug: string): PageProps<'/blog/[slug]'> =>
  ({ params: Promise.resolve({ slug }), searchParams: Promise.resolve({}) }) as PageProps<'/blog/[slug]'>;

describe('Post page', () => {
  it('prebuilds one page per post', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    expect(await generateStaticParams()).toEqual(examplePosts.map(({ slug }) => ({ slug })));
  });

  it('still builds while there are no posts, with a placeholder that 404s', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue([]);

    expect(await generateStaticParams()).toEqual([{ slug: '__placeholder__' }]);
  });

  it('shows the post as an article headed by its title', async () => {
    vi.mocked(PostsRepository.findBySlug).mockResolvedValue(POST);

    render(await PostPage(propsFor(POST.slug)));

    expect(screen.getByRole('article')).toHaveTextContent('Why your site loses customers on a phone');
  });

  it('renders the body and its categories', async () => {
    vi.mocked(PostsRepository.findBySlug).mockResolvedValue(POST);

    render(await PostPage(propsFor(POST.slug)));

    expect([screen.getByText('Sample article body.').tagName, screen.getByText('Mobile').tagName]).toEqual([
      'P',
      'SPAN',
    ]);
  });

  it('reads the draft in draft mode', async () => {
    vi.mocked(draftMode).mockResolvedValueOnce({ isEnabled: true, enable: vi.fn(), disable: vi.fn() });
    vi.mocked(PostsRepository.findBySlug).mockResolvedValue(POST);

    await PostPage(propsFor(POST.slug));

    expect(PostsRepository.findBySlug).toHaveBeenCalledWith(POST.slug, { draft: true });
  });

  it('is a 404 for an unknown post', async () => {
    vi.mocked(PostsRepository.findBySlug).mockResolvedValue(null);
    vi.mocked(notFound).mockImplementationOnce(() => {
      throw new Error('NEXT_NOT_FOUND');
    });

    await expect(PostPage(propsFor('nope'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('is an article, titled and described by the post', async () => {
    vi.mocked(PostsRepository.findBySlug).mockResolvedValue(POST);

    expect(await generateMetadata(propsFor(POST.slug))).toMatchObject({
      title: 'Why your site loses customers on a phone',
      description: 'Sample excerpt.',
      openGraph: { type: 'article' },
    });
  });

  it('is dated by when the post was published', async () => {
    vi.mocked(PostsRepository.findBySlug).mockResolvedValue(POST);

    expect((await generateMetadata(propsFor(POST.slug))).openGraph).toMatchObject({
      publishedTime: POST.publishedAt,
    });
  });

  it('carries Article and breadcrumb structured data', async () => {
    vi.mocked(PostsRepository.findBySlug).mockResolvedValue(POST);

    render(await PostPage(propsFor(POST.slug)));

    expect(jsonLdTypes()).toEqual(['Article', 'BreadcrumbList']);
  });
});

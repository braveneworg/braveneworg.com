import { cacheTag } from 'next/cache';

import type { Payload } from 'payload';

import { getPayloadClient } from './payload-client';
import { PostsRepository } from './PostsRepository';

vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const POST = { id: 'post1', slug: 'why-your-site-loses-customers-on-a-phone', title: 'Why your site loses customers' };

const fakeFind = (docs: object[]): ReturnType<typeof vi.fn> => {
  const find = vi.fn(async () => ({ docs }));
  vi.mocked(getPayloadClient).mockResolvedValue({ find } as unknown as Payload);
  return find;
};

describe('PostsRepository.list', () => {
  it('lists published posts, newest first', async () => {
    const find = fakeFind([POST]);

    expect({ posts: await PostsRepository.list(), args: find.mock.calls[0]?.[0] }).toMatchObject({
      posts: [POST],
      args: { collection: 'posts', sort: '-publishedAt', pagination: false, draft: false, overrideAccess: false },
    });
  });

  it('is cached under the posts and categories tags', async () => {
    fakeFind([]);

    await PostsRepository.list();

    expect(cacheTag).toHaveBeenCalledWith('posts', 'categories');
  });
});

describe('PostsRepository.findBySlug', () => {
  it('finds a published post', async () => {
    const find = fakeFind([POST]);

    expect({ post: await PostsRepository.findBySlug(POST.slug), args: find.mock.calls[0]?.[0] }).toMatchObject({
      post: POST,
      args: { where: { slug: { equals: POST.slug } }, depth: 1, overrideAccess: false },
    });
  });

  it('is cached under the tags of everything a post shows', async () => {
    fakeFind([POST]);

    await PostsRepository.findBySlug(POST.slug);

    expect(cacheTag).toHaveBeenCalledWith('posts', 'categories', 'media');
  });

  it('reads the latest draft, uncached, in draft mode', async () => {
    const find = fakeFind([POST]);

    await PostsRepository.findBySlug(POST.slug, { draft: true });

    expect({ args: find.mock.calls[0]?.[0], cached: vi.mocked(cacheTag).mock.calls.length }).toMatchObject({
      args: { draft: true, overrideAccess: true },
      cached: 0,
    });
  });

  it('returns null for an unknown post', async () => {
    fakeFind([]);

    expect(await PostsRepository.findBySlug('nope')).toBeNull();
  });
});

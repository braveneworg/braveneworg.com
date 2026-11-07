import { cacheLife, cacheTag } from 'next/cache';

import type { Payload } from 'payload';

import { PagesRepository } from './PagesRepository';
import { getPayloadClient } from './payload-client';

vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const HOME = { id: 'p1', slug: 'home', title: 'Home', layout: [] };

const fakeFind = (docs: object[]): ReturnType<typeof vi.fn> => {
  const find = vi.fn(async () => ({ docs }));
  vi.mocked(getPayloadClient).mockResolvedValue({ find } as unknown as Payload);
  return find;
};

describe('PagesRepository.findBySlug', () => {
  it('returns the published page for a slug', async () => {
    fakeFind([HOME]);

    expect(await PagesRepository.findBySlug('home')).toEqual(HOME);
  });

  it('reads as a visitor would: published only, access enforced', async () => {
    const find = fakeFind([HOME]);

    await PagesRepository.findBySlug('home');

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'pages',
        where: { slug: { equals: 'home' } },
        draft: false,
        overrideAccess: false,
      })
    );
  });

  it('caches for days under the pages tag and the tags of what a page embeds', async () => {
    fakeFind([HOME]);

    await PagesRepository.findBySlug('home');

    expect({ tags: vi.mocked(cacheTag).mock.calls[0], life: vi.mocked(cacheLife).mock.calls[0] }).toEqual({
      tags: ['pages', 'services', 'case-studies', 'towns', 'testimonials', 'media'],
      life: ['days'],
    });
  });

  it('reads the latest draft, uncached, in draft mode', async () => {
    const find = fakeFind([HOME]);

    await PagesRepository.findBySlug('home', { draft: true });

    expect({
      args: find.mock.calls[0]?.[0],
      cached: vi.mocked(cacheTag).mock.calls.length,
    }).toMatchObject({ args: { draft: true, overrideAccess: true }, cached: 0 });
  });

  it('returns null when there is no such page', async () => {
    fakeFind([]);

    expect(await PagesRepository.findBySlug('missing')).toBeNull();
  });
});

describe('PagesRepository.listSlugs', () => {
  it('lists the slugs of every published page', async () => {
    const find = fakeFind([{ slug: 'home' }, { slug: 'privacy' }]);

    expect({ slugs: await PagesRepository.listSlugs(), args: find.mock.calls[0]?.[0] }).toMatchObject({
      slugs: ['home', 'privacy'],
      args: { collection: 'pages', overrideAccess: false, pagination: false },
    });
  });

  it('is cached under the pages tag', async () => {
    fakeFind([]);

    await PagesRepository.listSlugs();

    expect(cacheTag).toHaveBeenCalledWith('pages');
  });
});

import { cacheLife, cacheTag } from 'next/cache';

import type { Payload } from 'payload';

import { createDocumentReader } from './document-reader';
import { getPayloadClient } from './payload-client';

vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const NCPS = { id: 'c1', slug: 'north-carolina-pro-services', title: 'North Carolina Pro Services' };
const SECOND = { id: 'c2', slug: 'second', title: 'Second' };

const fakeFind = (docs: object[]): ReturnType<typeof vi.fn> => {
  const find = vi.fn(async () => ({ docs }));
  vi.mocked(getPayloadClient).mockResolvedValue({ find } as unknown as Payload);
  return find;
};

// A versioned collection whose documents embed testimonials and images.
const caseStudies = createDocumentReader({
  collection: 'case-studies',
  tags: ['case-studies', 'testimonials', 'media'],
  listTags: ['case-studies', 'media'],
  depth: 2,
  listDepth: 1,
  sort: '-createdAt',
});

// A collection without versions: there is no draft to read, only a cache to skip.
const services = createDocumentReader({
  collection: 'services',
  tags: ['services'],
  depth: 1,
  listDepth: 1,
  sort: 'order',
  drafts: false,
});

describe('findBySlug', () => {
  it('returns the published document for a slug', async () => {
    fakeFind([NCPS]);

    expect(await caseStudies.findBySlug('north-carolina-pro-services')).toEqual(NCPS);
  });

  it('reads as a visitor would: one published document, access enforced, at the given depth', async () => {
    const find = fakeFind([NCPS]);

    await caseStudies.findBySlug('north-carolina-pro-services');

    expect(find).toHaveBeenCalledWith({
      collection: 'case-studies',
      where: { slug: { equals: 'north-carolina-pro-services' } },
      limit: 1,
      depth: 2,
      draft: false,
      overrideAccess: false,
    });
  });

  it('caches for days under the tags of everything one document shows', async () => {
    fakeFind([NCPS]);

    await caseStudies.findBySlug('north-carolina-pro-services');

    expect({ tags: vi.mocked(cacheTag).mock.calls[0], life: vi.mocked(cacheLife).mock.calls[0] }).toEqual({
      tags: ['case-studies', 'testimonials', 'media'],
      life: ['days'],
    });
  });

  it('reads the latest draft, uncached and past the access rules, in draft mode', async () => {
    const find = fakeFind([NCPS]);

    await caseStudies.findBySlug('north-carolina-pro-services', { draft: true });

    expect({ args: find.mock.calls[0]?.[0], cached: vi.mocked(cacheTag).mock.calls.length }).toMatchObject({
      args: { draft: true, overrideAccess: true },
      cached: 0,
    });
  });

  it('returns null when there is no such document', async () => {
    fakeFind([]);

    expect(await caseStudies.findBySlug('missing')).toBeNull();
  });

  it('never asks a collection without versions for a draft, but still skips the cache', async () => {
    const find = fakeFind([NCPS]);

    await services.findBySlug('launch-site', { draft: true });

    expect({ args: find.mock.calls[0]?.[0], cached: vi.mocked(cacheTag).mock.calls.length }).toEqual({
      args: {
        collection: 'services',
        where: { slug: { equals: 'launch-site' } },
        limit: 1,
        depth: 1,
        overrideAccess: true,
      },
      cached: 0,
    });
  });
});

describe('list', () => {
  it('lists every published document in the given order, at the list depth', async () => {
    const find = fakeFind([NCPS, SECOND]);

    expect({ docs: await caseStudies.list(), args: find.mock.calls[0]?.[0] }).toEqual({
      docs: [NCPS, SECOND],
      args: {
        collection: 'case-studies',
        sort: '-createdAt',
        pagination: false,
        depth: 1,
        draft: false,
        overrideAccess: false,
      },
    });
  });

  it('caches for days under the list tags', async () => {
    fakeFind([]);

    await caseStudies.list();

    expect({ tags: vi.mocked(cacheTag).mock.calls[0], life: vi.mocked(cacheLife).mock.calls[0] }).toEqual({
      tags: ['case-studies', 'media'],
      life: ['days'],
    });
  });

  it('tags the list with the collection alone when no list tags are given', async () => {
    fakeFind([]);

    await services.list();

    expect(cacheTag).toHaveBeenCalledWith('services');
  });

  it('reads the latest drafts, uncached, in draft mode', async () => {
    const find = fakeFind([]);

    await caseStudies.list({ draft: true });

    expect({ args: find.mock.calls[0]?.[0], cached: vi.mocked(cacheTag).mock.calls.length }).toMatchObject({
      args: { draft: true, overrideAccess: true },
      cached: 0,
    });
  });
});

describe('listSlugs', () => {
  it('is the slugs of the list', async () => {
    fakeFind([NCPS, SECOND]);

    expect(await caseStudies.listSlugs()).toEqual(['north-carolina-pro-services', 'second']);
  });
});

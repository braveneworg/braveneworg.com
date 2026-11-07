import { cacheTag } from 'next/cache';

import type { Payload } from 'payload';

import { CaseStudiesRepository } from './CaseStudiesRepository';
import { getPayloadClient } from './payload-client';

vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const NCPS = { id: 'c1', slug: 'north-carolina-pro-services', title: 'North Carolina Pro Services' };

const fakeFind = (docs: object[]): ReturnType<typeof vi.fn> => {
  const find = vi.fn(async () => ({ docs }));
  vi.mocked(getPayloadClient).mockResolvedValue({ find } as unknown as Payload);
  return find;
};

describe('CaseStudiesRepository.list', () => {
  it('lists published case studies, newest first', async () => {
    const find = fakeFind([NCPS]);

    expect({ studies: await CaseStudiesRepository.list(), args: find.mock.calls[0]?.[0] }).toMatchObject({
      studies: [NCPS],
      args: { collection: 'case-studies', sort: '-createdAt', pagination: false, draft: false, overrideAccess: false },
    });
  });

  it('is cached under the case-studies and media tags', async () => {
    fakeFind([]);

    await CaseStudiesRepository.list();

    expect(cacheTag).toHaveBeenCalledWith('case-studies', 'media');
  });
});

describe('CaseStudiesRepository.findBySlug', () => {
  it('finds a published case study with testimonials and images populated', async () => {
    const find = fakeFind([NCPS]);

    expect({
      study: await CaseStudiesRepository.findBySlug('north-carolina-pro-services'),
      args: find.mock.calls[0]?.[0],
    }).toMatchObject({
      study: NCPS,
      args: { where: { slug: { equals: 'north-carolina-pro-services' } }, depth: 2, overrideAccess: false },
    });
  });

  it('is cached under the tags of everything a case study shows', async () => {
    fakeFind([NCPS]);

    await CaseStudiesRepository.findBySlug('north-carolina-pro-services');

    expect(cacheTag).toHaveBeenCalledWith('case-studies', 'testimonials', 'media');
  });

  it('reads the latest draft, uncached, in draft mode', async () => {
    const find = fakeFind([NCPS]);

    await CaseStudiesRepository.findBySlug('north-carolina-pro-services', { draft: true });

    expect({ args: find.mock.calls[0]?.[0], cached: vi.mocked(cacheTag).mock.calls.length }).toMatchObject({
      args: { draft: true, overrideAccess: true },
      cached: 0,
    });
  });

  it('returns null for an unknown case study', async () => {
    fakeFind([]);

    expect(await CaseStudiesRepository.findBySlug('nope')).toBeNull();
  });
});

import { cacheTag } from 'next/cache';

import type { Payload } from 'payload';

import { getPayloadClient } from './payload-client';
import { TownsRepository } from './TownsRepository';

vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const CARY = { id: 't1', slug: 'cary', name: 'Cary' };

const fakeFind = (docs: object[]): ReturnType<typeof vi.fn> => {
  const find = vi.fn(async () => ({ docs }));
  vi.mocked(getPayloadClient).mockResolvedValue({ find } as unknown as Payload);
  return find;
};

describe('TownsRepository.list', () => {
  it('lists the published towns in the order they were added', async () => {
    const find = fakeFind([CARY]);

    expect({ towns: await TownsRepository.list(), args: find.mock.calls[0]?.[0] }).toMatchObject({
      towns: [CARY],
      args: { collection: 'towns', sort: 'createdAt', pagination: false, draft: false, overrideAccess: false },
    });
  });

  it('is cached under the towns tag', async () => {
    fakeFind([]);

    await TownsRepository.list();

    expect(cacheTag).toHaveBeenCalledWith('towns');
  });
});

describe('TownsRepository.findBySlug', () => {
  it('finds a published town with its case studies populated', async () => {
    const find = fakeFind([CARY]);

    expect({ town: await TownsRepository.findBySlug('cary'), args: find.mock.calls[0]?.[0] }).toMatchObject({
      town: CARY,
      args: { where: { slug: { equals: 'cary' } }, depth: 2, overrideAccess: false },
    });
  });

  it('is cached under the towns tag and the tags of what a town embeds', async () => {
    fakeFind([CARY]);

    await TownsRepository.findBySlug('cary');

    expect(cacheTag).toHaveBeenCalledWith('towns', 'case-studies', 'media');
  });

  it('reads the latest draft, uncached, in draft mode', async () => {
    const find = fakeFind([CARY]);

    await TownsRepository.findBySlug('cary', { draft: true });

    expect({ args: find.mock.calls[0]?.[0], cached: vi.mocked(cacheTag).mock.calls.length }).toMatchObject({
      args: { draft: true, overrideAccess: true },
      cached: 0,
    });
  });

  it('returns null for an unknown town', async () => {
    fakeFind([]);

    expect(await TownsRepository.findBySlug('nowhere')).toBeNull();
  });
});

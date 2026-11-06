import { cacheLife, cacheTag } from 'next/cache';

import type { Payload } from 'payload';

import { getPayloadClient } from './payload-client';
import { ServicesRepository } from './ServicesRepository';

vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const LAUNCH = { id: 's1', slug: 'launch-site', title: 'Launch Site' };
const REBUILD = { id: 's2', slug: 'rebuild', title: 'Rebuild' };

const fakeFind = (docs: object[]): ReturnType<typeof vi.fn> => {
  const find = vi.fn(async () => ({ docs }));
  vi.mocked(getPayloadClient).mockResolvedValue({ find } as unknown as Payload);
  return find;
};

describe('ServicesRepository.list', () => {
  it('lists every service in display order', async () => {
    const find = fakeFind([LAUNCH, REBUILD]);

    expect({ services: await ServicesRepository.list(), args: find.mock.calls[0]?.[0] }).toMatchObject({
      services: [LAUNCH, REBUILD],
      args: { collection: 'services', sort: 'order', pagination: false, overrideAccess: false },
    });
  });

  it('caches for days under the services tag', async () => {
    fakeFind([]);

    await ServicesRepository.list();

    expect([vi.mocked(cacheTag).mock.calls, vi.mocked(cacheLife).mock.calls]).toEqual([[['services']], [['days']]]);
  });

  it('bypasses the cache in draft mode', async () => {
    fakeFind([]);

    await ServicesRepository.list({ draft: true });

    expect(cacheTag).not.toHaveBeenCalled();
  });
});

describe('ServicesRepository.findBySlug', () => {
  it('finds one service by slug', async () => {
    fakeFind([LAUNCH, REBUILD]);

    expect(await ServicesRepository.findBySlug('rebuild')).toEqual(REBUILD);
  });

  it('returns null for an unknown slug', async () => {
    fakeFind([LAUNCH]);

    expect(await ServicesRepository.findBySlug('nope')).toBeNull();
  });
});

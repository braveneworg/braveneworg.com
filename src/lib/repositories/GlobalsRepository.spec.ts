import { cacheLife, cacheTag } from 'next/cache';

import type { Payload } from 'payload';

import { GlobalsRepository } from './GlobalsRepository';
import { getPayloadClient } from './payload-client';

vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const fakeFindGlobal = (): ReturnType<typeof vi.fn> => {
  const findGlobal = vi.fn(async ({ slug }: { slug: string }) => ({ id: slug }));
  vi.mocked(getPayloadClient).mockResolvedValue({ findGlobal } as unknown as Payload);
  return findGlobal;
};

describe('GlobalsRepository', () => {
  it.each([
    ['site-settings', GlobalsRepository.siteSettings],
    ['header', GlobalsRepository.header],
    ['footer', GlobalsRepository.footer],
    ['pricing', GlobalsRepository.pricing],
  ])('reads the %s global as a visitor', async (slug, read) => {
    const findGlobal = fakeFindGlobal();

    await read();

    expect(findGlobal).toHaveBeenCalledWith({ slug, depth: 1, overrideAccess: false });
  });

  it.each([
    ['site-settings', GlobalsRepository.siteSettings],
    ['header', GlobalsRepository.header],
    ['footer', GlobalsRepository.footer],
    ['pricing', GlobalsRepository.pricing],
  ])('caches the %s global for days under its own tag', async (tag, read) => {
    fakeFindGlobal();

    await read();

    expect([vi.mocked(cacheTag).mock.calls, vi.mocked(cacheLife).mock.calls]).toEqual([[[tag]], [['days']]]);
  });

  it('returns the global document', async () => {
    fakeFindGlobal();

    expect(await GlobalsRepository.header()).toEqual({ id: 'header' });
  });
});

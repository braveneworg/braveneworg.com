/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { cacheLife, cacheTag } from 'next/cache';

import type { Payload } from 'payload';

import { GlobalsRepository } from './GlobalsRepository';
import { getPayloadClient } from './payload-client';

vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const PRICES = { auditPrice: 300 };

const fakeFindGlobal = (fields: object = {}): ReturnType<typeof vi.fn> => {
  const findGlobal = vi.fn(async ({ slug }: { slug: string }) => ({
    id: slug,
    ...(slug === 'pricing' ? PRICES : fields),
  }));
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
  ])('caches the %s global for days under its own tag and the prices', async (tag, read) => {
    fakeFindGlobal();

    await read();

    expect([vi.mocked(cacheTag).mock.calls[0], vi.mocked(cacheLife).mock.calls[0]]).toEqual([
      [tag, 'pricing'],
      ['days'],
    ]);
  });

  it('caches the pricing global for days under its own tag, once', async () => {
    fakeFindGlobal();

    await GlobalsRepository.pricing();

    expect([vi.mocked(cacheTag).mock.calls[0], vi.mocked(cacheLife).mock.calls[0]]).toEqual([['pricing'], ['days']]);
  });

  it('writes each price token in a global as the price the owner set', async () => {
    fakeFindGlobal({ contactNote: 'Audits are {{auditPrice}}.' });

    expect(await GlobalsRepository.footer()).toEqual({ id: 'footer', contactNote: 'Audits are $300.' });
  });

  it('returns the prices themselves as numbers', async () => {
    fakeFindGlobal();

    expect(await GlobalsRepository.pricing()).toEqual({ id: 'pricing', auditPrice: 300 });
  });

  it('returns the global document', async () => {
    fakeFindGlobal();

    expect(await GlobalsRepository.header()).toEqual({ id: 'header' });
  });
});

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { cacheLife, cacheTag } from 'next/cache';

import type { Payload } from 'payload';

import { getPayloadClient } from './payload-client';
import { priced, PRICED_TAG } from './priced';

vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const fakePricing = (prices: object): ReturnType<typeof vi.fn> => {
  const findGlobal = vi.fn(async () => ({ id: 'pricing', ...prices }));
  vi.mocked(getPayloadClient).mockResolvedValue({ findGlobal } as unknown as Payload);
  return findGlobal;
};

describe('priced', () => {
  it('writes each price token in a document as the price the owner set', async () => {
    fakePricing({ auditPrice: 300, launchSitePrice: 5000 });

    expect(
      await priced({ price: 'from {{launchSitePrice}}', faq: [{ answer: 'An audit is {{auditPrice}}.' }] })
    ).toEqual({ price: 'from $5,000', faq: [{ answer: 'An audit is $300.' }] });
  });

  it('reads the prices as a visitor would', async () => {
    const findGlobal = fakePricing({ auditPrice: 300 });

    await priced('{{auditPrice}}');

    expect(findGlobal).toHaveBeenCalledWith({ slug: 'pricing', depth: 0, overrideAccess: false });
  });

  // A price change expires the tag, and with it every read that wrote the old price.
  it('caches the prices for days under the pricing tag', async () => {
    fakePricing({ auditPrice: 300 });

    await priced('{{auditPrice}}');

    expect([vi.mocked(cacheTag).mock.calls, vi.mocked(cacheLife).mock.calls]).toEqual([[['pricing']], [['days']]]);
  });

  it('names the tag a cached read of priced content has to carry', () => {
    expect(PRICED_TAG).toBe('pricing');
  });

  it('passes on a document that was not found', async () => {
    fakePricing({ auditPrice: 300 });

    expect(await priced(null)).toBeNull();
  });
});

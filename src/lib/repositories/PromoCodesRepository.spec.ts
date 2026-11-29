/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Payload } from 'payload';

import { getPayloadClient } from './payload-client';
import { PromoCodesRepository } from './PromoCodesRepository';

vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const CODE = {
  id: 'p1',
  code: 'EAKWTMC',
  active: true,
  offered: true,
  ladder: [{ redemptions: 3, percent: 33 }],
  updatedAt: '',
  createdAt: '',
};

describe('PromoCodesRepository.findActiveByCode', () => {
  // Never cached: a switched-off code must stop at once, and the read happens
  // only on an Apply or a submission, both rate-limited.
  it('looks the code up among the active ones, with access overridden and no cache', async () => {
    const find = vi.fn(async () => ({ docs: [CODE] }));
    vi.mocked(getPayloadClient).mockResolvedValue({ find } as unknown as Payload);

    await PromoCodesRepository.findActiveByCode('EAKWTMC');

    expect(find).toHaveBeenCalledWith({
      collection: 'promo-codes',
      where: { and: [{ code: { equals: 'EAKWTMC' } }, { active: { equals: true } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      context: { skipStanding: true },
    });
  });

  it('returns the code', async () => {
    vi.mocked(getPayloadClient).mockResolvedValue({
      find: vi.fn(async () => ({ docs: [CODE] })),
    } as unknown as Payload);

    expect(await PromoCodesRepository.findActiveByCode('EAKWTMC')).toEqual(CODE);
  });

  it('returns null for a code that is unknown or switched off', async () => {
    vi.mocked(getPayloadClient).mockResolvedValue({ find: vi.fn(async () => ({ docs: [] })) } as unknown as Payload);

    expect(await PromoCodesRepository.findActiveByCode('EAKWTMC')).toBeNull();
  });
});

describe('PromoCodesRepository.countRedemptions', () => {
  const count = vi.fn(async ({ collection }: { collection: string }) => ({
    totalDocs: collection === 'invoices' ? 2 : 4,
  }));

  beforeEach(() => {
    vi.mocked(getPayloadClient).mockResolvedValue({ count } as unknown as Payload);
  });

  // Derived from the requests and invoices that hold the code, never stored, so deleting an unpaid request or
  // cancelling an invoice frees its slot on the ladder.
  it('adds the audit requests and the invoices that hold the code', async () => {
    expect(await PromoCodesRepository.countRedemptions('EAKWTMC')).toBe(6);
  });

  it('counts the audit requests that hold the code', async () => {
    await PromoCodesRepository.countRedemptions('EAKWTMC');

    expect(count).toHaveBeenCalledWith({
      collection: 'audit-requests',
      where: { 'promo.code': { equals: 'EAKWTMC' } },
      overrideAccess: true,
    });
  });

  it('counts the invoices that hold the code and were not cancelled', async () => {
    await PromoCodesRepository.countRedemptions('EAKWTMC');

    expect(count).toHaveBeenCalledWith({
      collection: 'invoices',
      where: { and: [{ 'promo.code': { equals: 'EAKWTMC' } }, { status: { not_equals: 'cancelled' } }] },
      overrideAccess: true,
    });
  });
});

describe('PromoCodesRepository.findOffered', () => {
  it('reads the one active code offered on the site, the latest flagged first', async () => {
    const find = vi.fn(async () => ({ docs: [CODE] }));
    vi.mocked(getPayloadClient).mockResolvedValue({ find } as unknown as Payload);

    await PromoCodesRepository.findOffered();

    expect(find).toHaveBeenCalledWith({
      collection: 'promo-codes',
      where: { and: [{ offered: { equals: true } }, { active: { equals: true } }] },
      sort: '-updatedAt',
      limit: 1,
      depth: 0,
      overrideAccess: true,
      context: { skipStanding: true },
    });
  });

  it('returns null when no active code is offered', async () => {
    vi.mocked(getPayloadClient).mockResolvedValue({ find: vi.fn(async () => ({ docs: [] })) } as unknown as Payload);

    expect(await PromoCodesRepository.findOffered()).toBeNull();
  });
});

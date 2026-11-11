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
  // Derived from the requests that hold the code, never stored, so deleting
  // an unpaid request frees its slot on the ladder.
  it('counts the audit requests that hold the code', async () => {
    const count = vi.fn<(options: object) => Promise<{ totalDocs: number }>>(async () => ({ totalDocs: 4 }));
    vi.mocked(getPayloadClient).mockResolvedValue({ count } as unknown as Payload);

    const redemptions = await PromoCodesRepository.countRedemptions('EAKWTMC');

    expect({ redemptions, query: count.mock.calls[0]?.[0] }).toEqual({
      redemptions: 4,
      query: {
        collection: 'audit-requests',
        where: { 'promo.code': { equals: 'EAKWTMC' } },
        overrideAccess: true,
      },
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

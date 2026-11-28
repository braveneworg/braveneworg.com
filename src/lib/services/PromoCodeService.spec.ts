/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { PromoCodesRepository } from '@/lib/repositories/PromoCodesRepository';

import { PromoCodeService } from './PromoCodeService';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/repositories/PromoCodesRepository', () => ({
  PromoCodesRepository: { findActiveByCode: vi.fn(), countRedemptions: vi.fn(), findOffered: vi.fn() },
}));

const TIERED = {
  id: 'p1',
  code: 'EAKWTMC',
  active: true,
  offered: true,
  ladder: [
    { redemptions: 3, percent: 33 },
    { redemptions: 3, percent: 20 },
    { redemptions: 3, percent: 15 },
  ],
  updatedAt: '',
  createdAt: '',
};
const FLAT = { ...TIERED, id: 'p2', code: 'FFKWTMC', ladder: [{ redemptions: 1, percent: 50 }] };

describe('PromoCodeService.quote', () => {
  beforeEach(() => {
    vi.mocked(PromoCodesRepository.findActiveByCode).mockResolvedValue(TIERED);
    vi.mocked(PromoCodesRepository.countRedemptions).mockResolvedValue(0);
  });

  it('reads the code the way the form shows it, whatever the visitor typed', async () => {
    await PromoCodeService.quote('ea-kwt mc', 250);

    expect(PromoCodesRepository.findActiveByCode).toHaveBeenCalledWith('EAKWTMC');
  });

  it('quotes the percent the next redemption gets, and the price after it', async () => {
    vi.mocked(PromoCodesRepository.countRedemptions).mockResolvedValue(4);

    expect(await PromoCodeService.quote('EAKWTMC', 250)).toEqual({ code: 'EAKWTMC', percent: 20, amount: 200 });
  });

  it('quotes the first step for a code never redeemed', async () => {
    expect(await PromoCodeService.quote('EAKWTMC', 250)).toEqual({ code: 'EAKWTMC', percent: 33, amount: 167.5 });
  });

  it('refuses a string that could never be a code without asking the database', async () => {
    expect({
      quote: await PromoCodeService.quote('FREE', 250),
      looked: vi.mocked(PromoCodesRepository.findActiveByCode).mock.calls.length,
    }).toEqual({ quote: null, looked: 0 });
  });

  it('refuses a code that is unknown or switched off', async () => {
    vi.mocked(PromoCodesRepository.findActiveByCode).mockResolvedValue(null);

    expect(await PromoCodeService.quote('EAKWTMC', 250)).toBeNull();
  });
});

describe('PromoCodeService.offered', () => {
  // The request-a-code form hands out the one offered code, with the percent
  // it gives right now, and whether that percent will step down.
  it('describes the offered code at its current step', async () => {
    vi.mocked(PromoCodesRepository.findOffered).mockResolvedValue(TIERED);
    vi.mocked(PromoCodesRepository.countRedemptions).mockResolvedValue(3);

    expect(await PromoCodeService.offered()).toEqual({ code: 'EAKWTMC', percent: 20, tiered: true });
  });

  it('marks a flat code as not tiered', async () => {
    vi.mocked(PromoCodesRepository.findOffered).mockResolvedValue(FLAT);
    vi.mocked(PromoCodesRepository.countRedemptions).mockResolvedValue(9);

    expect(await PromoCodeService.offered()).toEqual({ code: 'FFKWTMC', percent: 50, tiered: false });
  });

  it('is null when no active code is offered', async () => {
    vi.mocked(PromoCodesRepository.findOffered).mockResolvedValue(null);

    expect(await PromoCodeService.offered()).toBeNull();
  });
});

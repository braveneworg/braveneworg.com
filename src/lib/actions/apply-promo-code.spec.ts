/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { headers } from 'next/headers';

import { logger } from '@/lib/logger';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { PromoCodeService } from '@/lib/services/PromoCodeService';
import { PromoRateLimiter } from '@/lib/services/RateLimiter';

import { applyPromoCode } from './apply-promo-code';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('@/lib/services/AuditPaymentService', () => ({ AuditPaymentService: { price: vi.fn() } }));
vi.mock('@/lib/services/PromoCodeService', () => ({ PromoCodeService: { quote: vi.fn() } }));
vi.mock('@/lib/services/RateLimiter', () => ({ PromoRateLimiter: { check: vi.fn() } }));

const QUOTE = { code: 'EAKWTMC', percent: 33, amount: 167.5 };

describe('applyPromoCode', () => {
  beforeEach(() => {
    vi.mocked(headers).mockResolvedValue(new Headers({ 'x-forwarded-for': '203.0.113.7' }));
    vi.mocked(PromoRateLimiter.check).mockReturnValue({ allowed: true });
    vi.mocked(AuditPaymentService.price).mockResolvedValue(250);
    vi.mocked(PromoCodeService.quote).mockResolvedValue(QUOTE);
  });

  it('quotes a valid code against the audit’s price', async () => {
    expect({
      result: await applyPromoCode('ea kwt mc'),
      asked: vi.mocked(PromoCodeService.quote).mock.calls[0],
    }).toEqual({ result: { success: true, quote: QUOTE }, asked: ['ea kwt mc', 250] });
  });

  it('says a code is not valid when the service has no quote for it', async () => {
    vi.mocked(PromoCodeService.quote).mockResolvedValue(null);

    expect(await applyPromoCode('FREE50')).toEqual({ success: false, error: 'That code is not valid.' });
  });

  it('refuses anything but a short string without asking the service', async () => {
    expect({
      result: await applyPromoCode({ code: 'EAKWTMC' }),
      asked: vi.mocked(PromoCodeService.quote).mock.calls.length,
    }).toEqual({ result: { success: false, error: 'That code is not valid.' }, asked: 0 });
  });

  // Guessing is the one attack on a code: its own limiter, so the lead gate's
  // budget for the submission and the payment is never spent on tries here.
  it('rate-limits by the visitor’s address, on the promo limiter', async () => {
    vi.mocked(PromoRateLimiter.check).mockReturnValue({ allowed: false });

    expect({
      result: await applyPromoCode('EAKWTMC'),
      key: vi.mocked(PromoRateLimiter.check).mock.calls[0]?.[0],
    }).toEqual({
      result: { success: false, error: 'Too many tries from your connection. Please try again in a few minutes.' },
      key: '203.0.113.7',
    });
  });

  it('answers that the check is unavailable when something fails, and logs why', async () => {
    vi.mocked(AuditPaymentService.price).mockRejectedValue(new Error('no price'));

    expect({ result: await applyPromoCode('EAKWTMC'), logged: vi.mocked(logger.error).mock.calls[0] }).toEqual({
      result: { success: false, error: 'We could not check that code right now. Please try again.' },
      logged: ['Promo code check failed', { err: expect.any(Error) }],
    });
  });
});

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { AuditPaymentService } from '@/lib/services/AuditPaymentService';

import { auditCheckoutSettings } from './audit-checkout-settings';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/services/AuditPaymentService', () => ({ AuditPaymentService: { price: vi.fn() } }));

describe('auditCheckoutSettings', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY', 'pk_test_placeholder');
    vi.mocked(AuditPaymentService.price).mockResolvedValue(250);
  });

  it('pairs the publishable key with the audit’s price', async () => {
    expect(await auditCheckoutSettings()).toEqual({ publishableKey: 'pk_test_placeholder', amount: 250 });
  });

  // Without Stripe the form still takes requests; it just offers no pay button.
  it('is undefined without a publishable key, without asking for the price', async () => {
    vi.stubEnv('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY', undefined);

    expect({
      settings: await auditCheckoutSettings(),
      priced: vi.mocked(AuditPaymentService.price).mock.calls.length,
    }).toEqual({ settings: undefined, priced: 0 });
  });

  it('is undefined when the audit has no price, so the page still renders', async () => {
    vi.mocked(AuditPaymentService.price).mockRejectedValue(
      new Error('The audit price in Pricing is not a whole number of dollars')
    );

    expect(await auditCheckoutSettings()).toBeUndefined();
  });
});

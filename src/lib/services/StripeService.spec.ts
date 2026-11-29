/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import Stripe from 'stripe';

import { StripeService } from './StripeService';

const create = vi.fn();
const retrieve = vi.fn();
const expire = vi.fn();
const constructEvent = vi.fn();
const retrieveCoupon = vi.fn();
const createCoupon = vi.fn();

// A class, because the service calls `new Stripe(key)`.
vi.mock('stripe', () => ({
  default: vi.fn(
    class {
      checkout = { sessions: { create, retrieve, expire } };
      coupons = { retrieve: retrieveCoupon, create: createCoupon };
      webhooks = { constructEvent };
    }
  ),
}));

/** What stripe-node throws: an error carrying Stripe's `code`. */
const stripeError = (code: string): Error => Object.assign(new Error(code), { code });

const INPUT = {
  owner: { auditRequestId: 'a1' },
  email: 'pat@example.com',
  amount: 250,
  returnUrl: 'https://www.braveneworg.com/audit/pay/abc',
  line: { name: 'Website Audit', description: 'A recorded video review of https://ncpsweb.com' },
  paymentDescription: 'Website audit for North Carolina Pro Services',
};

describe('StripeService', () => {
  beforeEach(() => {
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_fake');
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_placeholder');
    create.mockResolvedValue({ id: 'cs_test_1', client_secret: 'cs_test_1_secret' });
    retrieve.mockResolvedValue({ id: 'cs_test_1', status: 'open' });
    expire.mockResolvedValue({ id: 'cs_test_1', status: 'expired' });
    constructEvent.mockReturnValue({ id: 'evt_1', type: 'checkout.session.completed' });
    retrieveCoupon.mockResolvedValue({ id: 'audit-33-off', percent_off: 33 });
    createCoupon.mockResolvedValue({ id: 'audit-33-off', percent_off: 33 });
  });

  it('builds the client from the secret key', async () => {
    await StripeService.createCheckoutSession(INPUT);

    expect(Stripe).toHaveBeenCalledWith('sk_test_fake');
  });

  it('refuses to work without a secret key, rather than calling Stripe unauthenticated', async () => {
    vi.stubEnv('STRIPE_SECRET_KEY', undefined);

    await expect(StripeService.createCheckoutSession(INPUT)).rejects.toThrow('STRIPE_SECRET_KEY is not set');
  });

  describe('createCheckoutSession', () => {
    it('creates an embedded, one-off session that charges the price in cents', async () => {
      await StripeService.createCheckoutSession(INPUT);

      expect(create.mock.calls[0]?.[0]).toMatchObject({
        ui_mode: 'embedded_page',
        mode: 'payment',
        line_items: [
          {
            quantity: 1,
            price_data: { currency: 'usd', unit_amount: 25000, product_data: { name: 'Website Audit' } },
          },
        ],
      });
    });

    // Decision: a bank redirect and the in-modal path both land on the pay
    // page, which reads the request's state rather than trusting the URL.
    it('returns to the pay page only when a payment method needs a redirect', async () => {
      await StripeService.createCheckoutSession(INPUT);

      expect(create.mock.calls[0]?.[0]).toMatchObject({
        redirect_on_completion: 'if_required',
        return_url: 'https://www.braveneworg.com/audit/pay/abc',
      });
    });

    // Decision: every payment creates a Customer, so Care Plan subscriptions
    // later attach to the same business.
    it('creates a Customer with the requester prefilled', async () => {
      await StripeService.createCheckoutSession(INPUT);

      expect(create.mock.calls[0]?.[0]).toMatchObject({
        customer_creation: 'always',
        customer_email: 'pat@example.com',
      });
    });

    it('ties the session and its payment to the audit request it pays for, for the webhook', async () => {
      await StripeService.createCheckoutSession(INPUT);

      expect(create.mock.calls[0]?.[0]).toMatchObject({
        client_reference_id: 'a1',
        metadata: { auditRequestId: 'a1' },
        payment_intent_data: {
          description: 'Website audit for North Carolina Pro Services',
          metadata: { auditRequestId: 'a1' },
        },
      });
    });

    // The webhook tells an invoice's session from an audit's by which of the two ids the metadata carries.
    it('ties the session and its payment to the invoice it pays for, for the webhook', async () => {
      await StripeService.createCheckoutSession({ ...INPUT, owner: { invoiceId: 'i1' } });

      expect(create.mock.calls[0]?.[0]).toMatchObject({
        client_reference_id: 'i1',
        metadata: { invoiceId: 'i1' },
        payment_intent_data: { metadata: { invoiceId: 'i1' } },
      });
    });

    it('names the line as the caller words it, so the Stripe receipt reads well', async () => {
      await StripeService.createCheckoutSession({
        ...INPUT,
        line: { name: 'Invoice INV-1001', description: 'From Brave New Org, LLC to Pat Client' },
      });

      expect(create.mock.calls[0]?.[0].line_items[0].price_data.product_data).toEqual({
        name: 'Invoice INV-1001',
        description: 'From Brave New Org, LLC to Pat Client',
      });
    });

    // Decision: the line stays at full price and the coupon takes the percent,
    // so the receipt shows the discount and Stripe does the arithmetic.
    it('applies the promo code as a coupon on the full-price line and names it in the metadata', async () => {
      await StripeService.createCheckoutSession({ ...INPUT, promo: { couponId: 'audit-33-off', code: 'EAKWTMC' } });

      expect(create.mock.calls[0]?.[0]).toMatchObject({
        discounts: [{ coupon: 'audit-33-off' }],
        metadata: { auditRequestId: 'a1', promoCode: 'EAKWTMC' },
        payment_intent_data: { metadata: { auditRequestId: 'a1', promoCode: 'EAKWTMC' } },
        line_items: [{ price_data: { unit_amount: 25000 } }],
      });
    });

    it('sends no discount and no code without a promo', async () => {
      await StripeService.createCheckoutSession(INPUT);

      expect({
        discounts: create.mock.calls[0]?.[0].discounts,
        metadata: create.mock.calls[0]?.[0].metadata,
      }).toEqual({ discounts: undefined, metadata: { auditRequestId: 'a1' } });
    });

    it('rounds a fractional price to whole cents', async () => {
      await StripeService.createCheckoutSession({ ...INPUT, amount: 149.5 });

      expect(create.mock.calls[0]?.[0].line_items[0].price_data.unit_amount).toBe(14950);
    });

    it('returns the session', async () => {
      expect(await StripeService.createCheckoutSession(INPUT)).toMatchObject({ id: 'cs_test_1' });
    });
  });

  describe('ensureCoupon', () => {
    // Decision: one coupon per percent, with a fixed id, made by the code on
    // first use; the owner creates nothing in the dashboard.
    it('reads the coupon for the percent by its fixed id', async () => {
      const id = await StripeService.ensureCoupon(33);

      expect({ id, read: retrieveCoupon.mock.calls[0]?.[0], created: createCoupon.mock.calls.length }).toEqual({
        id: 'audit-33-off',
        read: 'audit-33-off',
        created: 0,
      });
    });

    it('creates the coupon the first time, as a one-off percent off, named for the receipt', async () => {
      retrieveCoupon.mockRejectedValue(stripeError('resource_missing'));

      const id = await StripeService.ensureCoupon(33);

      expect({ id, created: createCoupon.mock.calls[0]?.[0] }).toEqual({
        id: 'audit-33-off',
        created: { id: 'audit-33-off', percent_off: 33, duration: 'once', name: '33% off' },
      });
    });

    it('settles for the coupon another request created a moment earlier', async () => {
      retrieveCoupon.mockRejectedValue(stripeError('resource_missing'));
      createCoupon.mockRejectedValue(stripeError('resource_already_exists'));

      expect(await StripeService.ensureCoupon(33)).toBe('audit-33-off');
    });

    it('passes any other failure on', async () => {
      retrieveCoupon.mockRejectedValue(stripeError('api_key_expired'));

      await expect(StripeService.ensureCoupon(33)).rejects.toThrow('api_key_expired');
    });

    it('passes a failure to create on, other than the race', async () => {
      retrieveCoupon.mockRejectedValue(stripeError('resource_missing'));
      createCoupon.mockRejectedValue(new Error('network'));

      await expect(StripeService.ensureCoupon(33)).rejects.toThrow('network');
    });
  });

  describe('retrieveCheckoutSession', () => {
    it('reads the session by id', async () => {
      await StripeService.retrieveCheckoutSession('cs_test_1');

      expect(retrieve).toHaveBeenCalledWith('cs_test_1');
    });
  });

  describe('expireCheckoutSession', () => {
    // An open session is a card form that can still take money: it is closed before an invoice is cancelled,
    // paid by hand or given a new amount.
    it('expires the session by id', async () => {
      await StripeService.expireCheckoutSession('cs_test_1');

      expect(expire).toHaveBeenCalledWith('cs_test_1');
    });

    it('returns the session as Stripe left it', async () => {
      expect(await StripeService.expireCheckoutSession('cs_test_1')).toMatchObject({ status: 'expired' });
    });
  });

  describe('constructEvent', () => {
    it('verifies the raw body against the signature with the webhook secret', () => {
      StripeService.constructEvent('{"raw":true}', 't=1,v1=abc');

      expect(constructEvent).toHaveBeenCalledWith('{"raw":true}', 't=1,v1=abc', 'whsec_placeholder');
    });

    it('refuses without a webhook secret, so an unsigned event is never trusted', () => {
      vi.stubEnv('STRIPE_WEBHOOK_SECRET', undefined);

      expect(() => StripeService.constructEvent('{}', 'sig')).toThrow('STRIPE_WEBHOOK_SECRET is not set');
    });

    it('returns the verified event', () => {
      expect(StripeService.constructEvent('{}', 'sig')).toMatchObject({ type: 'checkout.session.completed' });
    });
  });
});

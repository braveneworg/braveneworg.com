import Stripe from 'stripe';

import { StripeService } from './StripeService';

const create = vi.fn();
const retrieve = vi.fn();
const constructEvent = vi.fn();

// A class, because the service calls `new Stripe(key)`.
vi.mock('stripe', () => ({
  default: vi.fn(
    class {
      checkout = { sessions: { create, retrieve } };
      webhooks = { constructEvent };
    }
  ),
}));

const INPUT = {
  auditRequestId: 'a1',
  email: 'pat@example.com',
  businessName: 'North Carolina Pro Services',
  websiteUrl: 'https://ncpsweb.com',
  amount: 250,
  returnUrl: 'https://www.braveneworg.com/audit/pay/abc',
};

describe('StripeService', () => {
  beforeEach(() => {
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_fake');
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_placeholder');
    create.mockResolvedValue({ id: 'cs_test_1', client_secret: 'cs_test_1_secret' });
    retrieve.mockResolvedValue({ id: 'cs_test_1', status: 'open' });
    constructEvent.mockReturnValue({ id: 'evt_1', type: 'checkout.session.completed' });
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

    it('ties the session and its payment to the request, for the webhook', async () => {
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

    it('names the site in the line item so the Stripe receipt reads well', async () => {
      await StripeService.createCheckoutSession(INPUT);

      expect(create.mock.calls[0]?.[0].line_items[0].price_data.product_data.description).toBe(
        'A recorded video review of https://ncpsweb.com'
      );
    });

    it('rounds a fractional price to whole cents', async () => {
      await StripeService.createCheckoutSession({ ...INPUT, amount: 149.5 });

      expect(create.mock.calls[0]?.[0].line_items[0].price_data.unit_amount).toBe(14950);
    });

    it('returns the session', async () => {
      expect(await StripeService.createCheckoutSession(INPUT)).toMatchObject({ id: 'cs_test_1' });
    });
  });

  describe('retrieveCheckoutSession', () => {
    it('reads the session by id', async () => {
      await StripeService.retrieveCheckoutSession('cs_test_1');

      expect(retrieve).toHaveBeenCalledWith('cs_test_1');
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

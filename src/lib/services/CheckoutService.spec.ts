/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type Stripe from 'stripe';

import { StripeService } from '@/lib/services/StripeService';

import { CheckoutService, type NewSession, type SessionRequest } from './CheckoutService';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/services/StripeService', () => ({
  StripeService: {
    createCheckoutSession: vi.fn(),
    ensureCoupon: vi.fn(),
    retrieveCheckoutSession: vi.fn(),
    expireCheckoutSession: vi.fn(),
  },
}));

const session = (fields: Partial<Stripe.Checkout.Session>): Stripe.Checkout.Session =>
  fields as Stripe.Checkout.Session;

const OPEN = session({
  id: 'cs_open',
  status: 'open',
  payment_status: 'unpaid',
  amount_total: 25000,
  client_secret: 'cs_open_secret',
});
const EXPIRED = session({ id: 'cs_expired', status: 'expired', payment_status: 'unpaid', client_secret: null });
const PROCESSING = session({ id: 'cs_done', status: 'complete', payment_status: 'unpaid' });
const PAID = session({ id: 'cs_done', status: 'complete', payment_status: 'paid' });
const NEW = session({ id: 'cs_new', status: 'open', payment_status: 'unpaid', client_secret: 'cs_new_secret' });

const CHARGE: NewSession = {
  owner: { invoiceId: 'i1' },
  email: 'casey@example.com',
  amount: 250,
  returnUrl: 'https://www.example.com/invoice/abc',
  line: { name: 'Invoice INV-1001', description: 'Billed to Casey Client' },
  paymentDescription: 'Invoice INV-1001 for Casey Client',
};

const remembers = (
  sessionId: string | null = 'cs_remembered'
): { paid: boolean; checkoutSessionId: string | null } => ({
  paid: false,
  checkoutSessionId: sessionId,
});

const stripeHas = (stored: Stripe.Checkout.Session): void => {
  vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(stored);
};

describe('CheckoutService', () => {
  const remember = vi.fn();
  const charge = vi.fn();
  const request = (fields: Partial<SessionRequest> = {}): SessionRequest => ({ charge, remember, ...fields });

  beforeEach(() => {
    charge.mockResolvedValue(CHARGE);
    remember.mockResolvedValue(undefined);
    vi.mocked(StripeService.createCheckoutSession).mockResolvedValue(NEW);
    vi.mocked(StripeService.ensureCoupon).mockResolvedValue('audit-20-off');
    vi.mocked(StripeService.expireCheckoutSession).mockResolvedValue(EXPIRED);
    stripeHas(OPEN);
  });

  describe('read', () => {
    // Paid is paid, whoever wrote it: Stripe is not asked about a payment the site has recorded.
    it('takes the site’s own word that it is paid, and does not ask Stripe', async () => {
      const reading = await CheckoutService.read({ paid: true, checkoutSessionId: 'cs_remembered' });

      expect({ kind: reading.kind, asked: vi.mocked(StripeService.retrieveCheckoutSession).mock.calls }).toEqual({
        kind: 'paid',
        asked: [],
      });
    });

    it.each([null, undefined, ''])('is unpaid with no session remembered (%j), and does not ask Stripe', async (id) => {
      const reading = await CheckoutService.read({ paid: false, checkoutSessionId: id });

      expect({ kind: reading.kind, asked: vi.mocked(StripeService.retrieveCheckoutSession).mock.calls }).toEqual({
        kind: 'unpaid',
        asked: [],
      });
    });

    it('asks Stripe about the session that is remembered', async () => {
      await CheckoutService.read(remembers('cs_remembered'));

      expect(vi.mocked(StripeService.retrieveCheckoutSession).mock.calls).toEqual([['cs_remembered']]);
    });

    // The webhook can be seconds behind Checkout.
    it.each([
      ['paid', PAID],
      ['processing', PROCESSING],
      ['unpaid', OPEN],
      ['unpaid', EXPIRED],
    ] as const)('reads %s from what Stripe says of the session', async (kind, stored) => {
      stripeHas(stored);

      expect((await CheckoutService.read(remembers())).kind).toBe(kind);
    });
  });

  describe('sessionFor', () => {
    it('hands back the open session it read, and opens no other', async () => {
      const answer = await CheckoutService.sessionFor(await CheckoutService.read(remembers()), request());

      expect({
        answer,
        opened: vi.mocked(StripeService.createCheckoutSession).mock.calls.length,
        asked: charge.mock.calls.length,
        remembered: remember.mock.calls,
      }).toEqual({ answer: { kind: 'checkout', clientSecret: 'cs_open_secret' }, opened: 0, asked: 0, remembered: [] });
    });

    it('opens a session when none is remembered, and has it remembered', async () => {
      const answer = await CheckoutService.sessionFor(await CheckoutService.read(remembers(null)), request());

      expect({ answer, remembered: remember.mock.calls }).toEqual({
        answer: { kind: 'checkout', clientSecret: 'cs_new_secret' },
        remembered: [['cs_new']],
      });
    });

    it('replaces an expired session, without trying to expire it again', async () => {
      stripeHas(EXPIRED);

      const answer = await CheckoutService.sessionFor(await CheckoutService.read(remembers()), request());

      expect({ answer, expired: vi.mocked(StripeService.expireCheckoutSession).mock.calls }).toEqual({
        answer: { kind: 'checkout', clientSecret: 'cs_new_secret' },
        expired: [],
      });
    });

    it('opens the session for exactly what the charge says', async () => {
      await CheckoutService.sessionFor(await CheckoutService.read(remembers(null)), request());

      expect(vi.mocked(StripeService.createCheckoutSession).mock.calls).toEqual([[{ ...CHARGE, promo: undefined }]]);
    });

    it('carries a promo code as the coupon for its percent', async () => {
      charge.mockResolvedValue({ ...CHARGE, promo: { code: 'TWKWTMC', percent: 20 } });

      await CheckoutService.sessionFor(await CheckoutService.read(remembers(null)), request());

      expect({
        coupon: vi.mocked(StripeService.ensureCoupon).mock.calls,
        promo: vi.mocked(StripeService.createCheckoutSession).mock.calls[0]?.[0].promo,
      }).toEqual({ coupon: [[20]], promo: { couponId: 'audit-20-off', code: 'TWKWTMC' } });
    });

    it('asks for no coupon when the charge has no code', async () => {
      await CheckoutService.sessionFor(await CheckoutService.read(remembers(null)), request());

      expect(vi.mocked(StripeService.ensureCoupon).mock.calls).toEqual([]);
    });

    describe('when told what is owed', () => {
      it('hands back an open session that charges exactly that', async () => {
        const answer = await CheckoutService.sessionFor(
          await CheckoutService.read(remembers()),
          request({ owed: 250 })
        );

        expect({ answer, opened: vi.mocked(StripeService.createCheckoutSession).mock.calls.length }).toEqual({
          answer: { kind: 'checkout', clientSecret: 'cs_open_secret' },
          opened: 0,
        });
      });

      // A code applied since, or a line changed: the form on screen would charge the old amount.
      it('shuts an open session that charges another amount, and opens one that does not', async () => {
        const answer = await CheckoutService.sessionFor(
          await CheckoutService.read(remembers()),
          request({ owed: 200 })
        );

        expect({ answer, expired: vi.mocked(StripeService.expireCheckoutSession).mock.calls }).toEqual({
          answer: { kind: 'checkout', clientSecret: 'cs_new_secret' },
          expired: [['cs_open']],
        });
      });

      // 0.1 + 0.2 dollars is 30 cents, not 30.000000000000004.
      it('compares in whole cents', async () => {
        stripeHas(session({ ...OPEN, amount_total: 30 }));

        await CheckoutService.sessionFor(await CheckoutService.read(remembers()), request({ owed: 0.1 + 0.2 }));

        expect(vi.mocked(StripeService.expireCheckoutSession).mock.calls).toEqual([]);
      });
    });

    it('hands back an open session whatever it charges when not told what is owed', async () => {
      stripeHas(session({ ...OPEN, amount_total: 1 }));

      const answer = await CheckoutService.sessionFor(await CheckoutService.read(remembers()), request());

      expect(answer).toEqual({ kind: 'checkout', clientSecret: 'cs_open_secret' });
    });

    it('fails loudly on a session Stripe gave no client secret for', async () => {
      vi.mocked(StripeService.createCheckoutSession).mockResolvedValue(session({ id: 'cs_bare', client_secret: null }));

      await expect(CheckoutService.sessionFor(await CheckoutService.read(remembers(null)), request())).rejects.toThrow(
        'Checkout Session cs_bare has no client secret'
      );
    });

    it('opens nothing when the charge cannot be worked out', async () => {
      charge.mockRejectedValue(new Error('The audit price in Pricing is not a whole number of dollars'));

      await expect(CheckoutService.sessionFor(await CheckoutService.read(remembers(null)), request())).rejects.toThrow(
        'not a whole number'
      );
      expect(vi.mocked(StripeService.createCheckoutSession).mock.calls).toEqual([]);
    });
  });

  describe('close', () => {
    it.each([
      ['paid', PAID],
      ['settling', PROCESSING],
    ] as const)('says the money is collected when the session is %s, and shuts nothing', async (_, stored) => {
      stripeHas(stored);

      const closure = await CheckoutService.close(await CheckoutService.read(remembers()));

      expect({ closure, expired: vi.mocked(StripeService.expireCheckoutSession).mock.calls }).toEqual({
        closure: 'collected',
        expired: [],
      });
    });

    it('says collected for a payment the site has recorded', async () => {
      expect(await CheckoutService.close(await CheckoutService.read({ paid: true }))).toBe('collected');
    });

    it('shuts an open session', async () => {
      const closure = await CheckoutService.close(await CheckoutService.read(remembers()));

      expect({ closure, expired: vi.mocked(StripeService.expireCheckoutSession).mock.calls }).toEqual({
        closure: 'closed',
        expired: [['cs_open']],
      });
    });

    // Stripe refuses to expire a session that is no longer open.
    it('leaves an expired session alone', async () => {
      stripeHas(EXPIRED);

      const closure = await CheckoutService.close(await CheckoutService.read(remembers()));

      expect({ closure, expired: vi.mocked(StripeService.expireCheckoutSession).mock.calls }).toEqual({
        closure: 'closed',
        expired: [],
      });
    });

    it('has nothing to shut when no session is remembered', async () => {
      expect(await CheckoutService.close(await CheckoutService.read(remembers(null)))).toBe('closed');
    });
  });

  describe('completed', () => {
    const PAID_AT = '2026-11-06T21:20:00.000Z';
    const COMPLETE = session({
      id: 'cs_done',
      status: 'complete',
      payment_status: 'paid',
      amount_total: 20000,
      payment_intent: 'pi_1',
      customer: 'cus_1',
      metadata: { auditRequestId: 'r1' },
    });

    it('reads what a paid session collected, in dollars, dated as it was told', () => {
      expect(CheckoutService.completed(COMPLETE, PAID_AT)?.payment).toEqual({
        checkoutSessionId: 'cs_done',
        paymentIntentId: 'pi_1',
        customerId: 'cus_1',
        amount: 200,
        paidAt: PAID_AT,
      });
    });

    it('reads the ids from the objects when Stripe expands them', () => {
      const expanded = session({
        ...COMPLETE,
        payment_intent: { id: 'pi_2' } as Stripe.PaymentIntent,
        customer: { id: 'cus_2' } as Stripe.Customer,
      });

      expect(CheckoutService.completed(expanded, PAID_AT)?.payment).toMatchObject({
        paymentIntentId: 'pi_2',
        customerId: 'cus_2',
      });
    });

    it('reads empty ids and no amount from a session that carries none', () => {
      const bare = session({ ...COMPLETE, payment_intent: null, customer: null, amount_total: null });

      expect(CheckoutService.completed(bare, PAID_AT)?.payment).toMatchObject({
        paymentIntentId: '',
        customerId: '',
        amount: 0,
      });
    });

    it('says an audit request owns a session that names one', () => {
      expect(CheckoutService.completed(COMPLETE, PAID_AT)?.owner).toEqual({ auditRequestId: 'r1' });
    });

    it('says an invoice owns a session that names one', () => {
      const forInvoice = session({ ...COMPLETE, metadata: { invoiceId: 'i1', promoCode: 'TWKWTMC' } });

      expect(CheckoutService.completed(forInvoice, PAID_AT)?.owner).toEqual({ invoiceId: 'i1' });
    });

    // A bank debit completes Checkout before the money settles; the later event carries `paid`.
    it.each(['unpaid', 'no_payment_required'] as const)('is nothing for a session whose payment is %s', (status) => {
      expect(CheckoutService.completed(session({ ...COMPLETE, payment_status: status }), PAID_AT)).toBeNull();
    });

    it.each([
      ['no metadata', null],
      ['metadata that names nothing', {}],
      ['an empty id', { auditRequestId: '' }],
    ])('is nothing for a paid session with %s: nothing here owns it', (_, metadata) => {
      expect(CheckoutService.completed(session({ ...COMPLETE, metadata }), PAID_AT)).toBeNull();
    });
  });
});

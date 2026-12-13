/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type Stripe from 'stripe';

import { logger } from '@/lib/logger';
import { PLAN_PRICES } from '@/lib/price-tokens';
import { AuditRequestsRepository } from '@/lib/repositories/AuditRequestsRepository';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { AuditCapacityService } from '@/lib/services/AuditCapacityService';
import { EmailService } from '@/lib/services/EmailService';
import { StripeService } from '@/lib/services/StripeService';

import { AuditPaymentService } from './AuditPaymentService';
import { CheckoutService } from './CheckoutService';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('@/lib/repositories/AuditRequestsRepository', () => ({
  AuditRequestsRepository: {
    findByPayToken: vi.fn(),
    findById: vi.fn(),
    saveCheckoutSession: vi.fn(),
    recordPayment: vi.fn(),
  },
}));
vi.mock('@/lib/repositories/GlobalsRepository', () => ({ GlobalsRepository: { pricing: vi.fn() } }));
vi.mock('@/lib/services/AuditCapacityService', () => ({ AuditCapacityService: { fullNow: vi.fn() } }));
vi.mock('@/lib/services/EmailService', () => ({
  EmailService: { sendRequesterPaidConfirmation: vi.fn(), sendOwnerPaidNotification: vi.fn() },
}));
vi.mock('@/lib/services/StripeService', () => ({
  StripeService: {
    createCheckoutSession: vi.fn(),
    retrieveCheckoutSession: vi.fn(),
    expireCheckoutSession: vi.fn(),
    ensureCoupon: vi.fn(),
  },
}));

const TOKEN = 'f'.repeat(64);
const REQUEST = {
  id: 'a1',
  businessName: 'North Carolina Pro Services',
  websiteUrl: 'https://ncpsweb.com',
  contactName: 'Pat Owner',
  email: 'pat@example.com',
  phone: null,
  message: null,
  status: 'new' as const,
  payment: { payToken: TOKEN },
  updatedAt: '',
  createdAt: '',
};
const PAID_REQUEST = {
  ...REQUEST,
  payment: { ...REQUEST.payment, checkoutSessionId: 'cs_1', paidAt: '2026-11-08T17:05:00.000Z', amount: 250 },
};
const OPEN_SESSION = {
  id: 'cs_1',
  status: 'open',
  payment_status: 'unpaid',
  client_secret: 'cs_1_secret',
  amount_total: 25000,
} as unknown as Stripe.Checkout.Session;
const COMPLETE_SESSION = {
  id: 'cs_1',
  status: 'complete',
  payment_status: 'paid',
  client_secret: null,
  payment_intent: 'pi_1',
  customer: 'cus_1',
  amount_total: 25000,
  metadata: { auditRequestId: 'a1' },
} as unknown as Stripe.Checkout.Session;
const PRICING = { id: 'pricing', ...PLAN_PRICES };
const FULL = { heading: 'Audits are full right now', message: 'Every audit slot is taken. Leave your email.' };

/** A completed session as the webhook route hands it over: read once by the checkout module, then recorded. */
const recordCompletedSession = async (stripeSession: Stripe.Checkout.Session, paidAt: string): Promise<string> => {
  const completed = CheckoutService.completed(stripeSession, paidAt);

  return completed && 'auditRequestId' in completed.owner
    ? AuditPaymentService.recordPayment(completed.owner.auditRequestId, completed.payment)
    : 'ignored';
};

describe('AuditPaymentService', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
    vi.mocked(GlobalsRepository.pricing).mockResolvedValue(PRICING);
    vi.mocked(AuditCapacityService.fullNow).mockResolvedValue(null);
    vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(REQUEST);
    vi.mocked(AuditRequestsRepository.findById).mockResolvedValue(REQUEST);
    vi.mocked(AuditRequestsRepository.saveCheckoutSession).mockResolvedValue(REQUEST);
    vi.mocked(AuditRequestsRepository.recordPayment).mockResolvedValue(PAID_REQUEST);
    vi.mocked(StripeService.createCheckoutSession).mockResolvedValue(OPEN_SESSION);
    vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(OPEN_SESSION);
    vi.mocked(StripeService.ensureCoupon).mockResolvedValue('audit-33-off');
    vi.mocked(EmailService.sendRequesterPaidConfirmation).mockResolvedValue(undefined);
    vi.mocked(EmailService.sendOwnerPaidNotification).mockResolvedValue(undefined);
  });

  describe('price', () => {
    // Decision: the charge reads the price setting every page writes, so the two can never disagree.
    it('is the audit price the owner set in Pricing', async () => {
      vi.mocked(GlobalsRepository.pricing).mockResolvedValue({ ...PRICING, auditPrice: 300 });

      expect(await AuditPaymentService.price()).toBe(300);
    });

    it.each([
      ['zero', 0],
      ['a negative amount', -250],
      ['cents', 249.5],
    ])('refuses to charge %s, rather than charging the wrong amount', async (_, auditPrice) => {
      vi.mocked(GlobalsRepository.pricing).mockResolvedValue({ ...PRICING, auditPrice });

      await expect(AuditPaymentService.price()).rejects.toThrow('The audit price in Pricing is not a whole number');
    });
  });

  // Decision: while full, the pay step refuses too. No fee is taken for an
  // audit the owner has no slot for; the requester is offered the waitlist.
  describe('startCheckout while audits are full', () => {
    const REMEMBERING = { ...REQUEST, payment: { ...REQUEST.payment, checkoutSessionId: 'cs_1' } };

    beforeEach(() => {
      vi.mocked(AuditCapacityService.fullNow).mockResolvedValue(FULL);
    });

    it('asks once, fresh, whether a session is remembered or not', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(REMEMBERING);

      await AuditPaymentService.startCheckout(TOKEN);

      expect(AuditCapacityService.fullNow).toHaveBeenCalledOnce();
    });

    it('answers full with the owner’s wording, and opens no session', async () => {
      const result = await AuditPaymentService.startCheckout(TOKEN);

      expect({ result, created: vi.mocked(StripeService.createCheckoutSession).mock.calls.length }).toEqual({
        result: { kind: 'full', notice: FULL },
        created: 0,
      });
    });

    // A session opened while a slot was free is not handed out again: only a
    // card form already on someone's screen is let through.
    it('does not hand back a remembered session that is still open', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(REMEMBERING);

      expect(await AuditPaymentService.startCheckout(TOKEN)).toEqual({ kind: 'full', notice: FULL });
    });

    // The pay page is Stripe's return URL: a requester whose own payment
    // took the last slot comes back to it and must read "paid", not "full".
    it('still says paid for a request the webhook already recorded', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(PAID_REQUEST);

      expect(await AuditPaymentService.startCheckout(TOKEN)).toEqual({ kind: 'paid' });
    });

    it('still says paid when Stripe has the payment ahead of the webhook', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(REMEMBERING);
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(COMPLETE_SESSION);

      expect(await AuditPaymentService.startCheckout(TOKEN)).toEqual({ kind: 'paid' });
    });

    it('still says processing for a completed session whose payment is on its way', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(REMEMBERING);
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue({
        ...COMPLETE_SESSION,
        payment_status: 'unpaid',
      } as unknown as Stripe.Checkout.Session);

      expect(await AuditPaymentService.startCheckout(TOKEN)).toEqual({ kind: 'processing' });
    });

    it('still says unknown for a token no request carries, without asking', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(null);

      expect({
        result: await AuditPaymentService.startCheckout(TOKEN),
        asked: vi.mocked(AuditCapacityService.fullNow).mock.calls.length,
      }).toEqual({ result: { kind: 'unknown' }, asked: 0 });
    });
  });

  describe('startCheckout', () => {
    it('creates a session for the request, priced from the setting, returning to its pay page', async () => {
      await AuditPaymentService.startCheckout(TOKEN);

      expect(StripeService.createCheckoutSession).toHaveBeenCalledWith({
        owner: { auditRequestId: 'a1' },
        email: 'pat@example.com',
        amount: 250,
        returnUrl: `https://www.braveneworg.com/audit/pay/${TOKEN}`,
        line: { name: 'Website Audit', description: 'A recorded video review of https://ncpsweb.com' },
        paymentDescription: 'Website audit for North Carolina Pro Services',
      });
    });

    it('creates a session without a promo for a request stored without one', async () => {
      await AuditPaymentService.startCheckout(TOKEN);

      expect({
        promo: vi.mocked(StripeService.createCheckoutSession).mock.calls[0]?.[0].promo,
        coupons: vi.mocked(StripeService.ensureCoupon).mock.calls.length,
      }).toEqual({ promo: undefined, coupons: 0 });
    });

    // Decision: the percent fixed at submission is what Checkout charges; the
    // coupon for that percent is made on first use.
    it('puts the request’s promo code on the session through the coupon for its percent', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue({
        ...REQUEST,
        promo: { code: 'EAKWTMC', percent: 33, amount: 167.5 },
      });

      await AuditPaymentService.startCheckout(TOKEN);

      expect({
        coupon: vi.mocked(StripeService.ensureCoupon).mock.calls[0],
        promo: vi.mocked(StripeService.createCheckoutSession).mock.calls[0]?.[0].promo,
      }).toEqual({ coupon: [33], promo: { couponId: 'audit-33-off', code: 'EAKWTMC' } });
    });

    it('remembers the session on the request and hands back its client secret', async () => {
      const result = await AuditPaymentService.startCheckout(TOKEN);

      expect({ result, saved: vi.mocked(AuditRequestsRepository.saveCheckoutSession).mock.calls[0] }).toEqual({
        result: { kind: 'checkout', clientSecret: 'cs_1_secret' },
        saved: ['a1', 'cs_1'],
      });
    });

    it('reuses an open session instead of starting a second one', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue({
        ...REQUEST,
        payment: { ...REQUEST.payment, checkoutSessionId: 'cs_1' },
      });

      const result = await AuditPaymentService.startCheckout(TOKEN);

      expect({ result, created: vi.mocked(StripeService.createCheckoutSession).mock.calls.length }).toEqual({
        result: { kind: 'checkout', clientSecret: 'cs_1_secret' },
        created: 0,
      });
    });

    // Decision (owner, 2026-12-13): the charge follows the price at payment (ADR 0002), so a card form opened
    // before the owner changed the audit price is shut and never charges the old one.
    it('replaces an open session that charges a price the owner has since changed', async () => {
      vi.mocked(GlobalsRepository.pricing).mockResolvedValue({ ...PRICING, auditPrice: 300 });
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue({
        ...REQUEST,
        payment: { ...REQUEST.payment, checkoutSessionId: 'cs_old' },
      });
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue({
        ...OPEN_SESSION,
        id: 'cs_old',
        client_secret: 'cs_old_secret',
      } as unknown as Stripe.Checkout.Session);

      const result = await AuditPaymentService.startCheckout(TOKEN);

      expect({
        result,
        expired: vi.mocked(StripeService.expireCheckoutSession).mock.calls,
        charged: vi.mocked(StripeService.createCheckoutSession).mock.calls[0]?.[0].amount,
        saved: vi.mocked(AuditRequestsRepository.saveCheckoutSession).mock.calls,
      }).toEqual({
        result: { kind: 'checkout', clientSecret: 'cs_1_secret' },
        expired: [['cs_old']],
        charged: 300,
        saved: [['a1', 'cs_1']],
      });
    });

    it('reuses an open session that charges the price less the request’s promo percent', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue({
        ...REQUEST,
        promo: { code: 'EAKWTMC', percent: 33, amount: 167.5 },
        payment: { ...REQUEST.payment, checkoutSessionId: 'cs_1' },
      });
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue({
        ...OPEN_SESSION,
        amount_total: 16750,
      } as unknown as Stripe.Checkout.Session);

      await AuditPaymentService.startCheckout(TOKEN);

      expect({
        expired: vi.mocked(StripeService.expireCheckoutSession).mock.calls.length,
        created: vi.mocked(StripeService.createCheckoutSession).mock.calls.length,
      }).toEqual({ expired: 0, created: 0 });
    });

    it('starts a fresh session when the remembered one has expired', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue({
        ...REQUEST,
        payment: { ...REQUEST.payment, checkoutSessionId: 'cs_old' },
      });
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue({
        ...OPEN_SESSION,
        id: 'cs_old',
        status: 'expired',
      } as unknown as Stripe.Checkout.Session);

      const result = await AuditPaymentService.startCheckout(TOKEN);

      expect({ result, saved: vi.mocked(AuditRequestsRepository.saveCheckoutSession).mock.calls[0] }).toEqual({
        result: { kind: 'checkout', clientSecret: 'cs_1_secret' },
        saved: ['a1', 'cs_1'],
      });
    });

    it('says paid for a request the webhook already recorded, without touching Stripe', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(PAID_REQUEST);

      const result = await AuditPaymentService.startCheckout(TOKEN);

      expect({ result, stripeCalls: vi.mocked(StripeService.retrieveCheckoutSession).mock.calls.length }).toEqual({
        result: { kind: 'paid' },
        stripeCalls: 0,
      });
    });

    // Decision: Stripe is read here, never written to the request; the webhook does that.
    it('says paid when Stripe has the payment but the webhook has not arrived, and records nothing', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue({
        ...REQUEST,
        payment: { ...REQUEST.payment, checkoutSessionId: 'cs_1' },
      });
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(COMPLETE_SESSION);

      const result = await AuditPaymentService.startCheckout(TOKEN);

      expect({ result, recorded: vi.mocked(AuditRequestsRepository.recordPayment).mock.calls.length }).toEqual({
        result: { kind: 'paid' },
        recorded: 0,
      });
    });

    it('says processing for a completed session whose payment is still on its way', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue({
        ...REQUEST,
        payment: { ...REQUEST.payment, checkoutSessionId: 'cs_1' },
      });
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue({
        ...COMPLETE_SESSION,
        payment_status: 'unpaid',
      } as unknown as Stripe.Checkout.Session);

      expect(await AuditPaymentService.startCheckout(TOKEN)).toEqual({ kind: 'processing' });
    });

    it('says unknown for a token no request carries', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(null);

      expect(await AuditPaymentService.startCheckout(TOKEN)).toEqual({ kind: 'unknown' });
    });

    it('fails when Stripe returns a session without a client secret', async () => {
      vi.mocked(StripeService.createCheckoutSession).mockResolvedValue({
        ...OPEN_SESSION,
        client_secret: null,
      } as unknown as Stripe.Checkout.Session);

      await expect(AuditPaymentService.startCheckout(TOKEN)).rejects.toThrow(
        'Checkout Session cs_1 has no client secret'
      );
    });
  });

  // The modal asks this once Checkout completes. A read only: the webhook
  // alone records a payment.
  describe('state', () => {
    const REMEMBERING = { ...REQUEST, payment: { ...REQUEST.payment, checkoutSessionId: 'cs_1' } };

    it('is paid once the webhook has recorded the payment, without asking Stripe', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(PAID_REQUEST);

      expect({
        state: await AuditPaymentService.state(TOKEN),
        stripeCalls: vi.mocked(StripeService.retrieveCheckoutSession).mock.calls.length,
      }).toEqual({ state: { kind: 'paid' }, stripeCalls: 0 });
    });

    it('is unpaid before any session exists', async () => {
      expect(await AuditPaymentService.state(TOKEN)).toEqual({ kind: 'unpaid' });
    });

    it('asks Stripe about a remembered session, and is paid when Stripe says so', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(REMEMBERING);
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(COMPLETE_SESSION);

      expect(await AuditPaymentService.state(TOKEN)).toEqual({ kind: 'paid' });
    });

    it('is processing for a completed session whose payment is still on its way', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(REMEMBERING);
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue({
        ...COMPLETE_SESSION,
        payment_status: 'unpaid',
      } as unknown as Stripe.Checkout.Session);

      expect(await AuditPaymentService.state(TOKEN)).toEqual({ kind: 'processing' });
    });

    it('is unpaid while the remembered session is still open', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(REMEMBERING);

      expect(await AuditPaymentService.state(TOKEN)).toEqual({ kind: 'unpaid' });
    });

    // The pay step is where "full" is decided; a read of the state never opens or refuses anything.
    it('never asks whether audits are full, and opens no session', async () => {
      vi.mocked(AuditCapacityService.fullNow).mockResolvedValue(FULL);

      expect({
        state: await AuditPaymentService.state(TOKEN),
        asked: vi.mocked(AuditCapacityService.fullNow).mock.calls.length,
        created: vi.mocked(StripeService.createCheckoutSession).mock.calls.length,
      }).toEqual({ state: { kind: 'unpaid' }, asked: 0, created: 0 });
    });

    it('is unknown for a token no request carries', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(null);

      expect(await AuditPaymentService.state(TOKEN)).toEqual({ kind: 'unknown' });
    });
  });

  // What the pay page shows of the request behind a token.
  describe('bill', () => {
    it('names the request and the amount owed: the audit price, without a promo code', async () => {
      expect(await AuditPaymentService.bill(TOKEN)).toEqual({
        businessName: 'North Carolina Pro Services',
        websiteUrl: 'https://ncpsweb.com',
        requester: { email: 'pat@example.com' },
        amount: 250,
      });
    });

    // ADR 0002: the percent was fixed when the request was stored; the price
    // is read now, as Checkout reads it, so the page and the charge agree.
    it('takes the percent the promo code fixed off the price as it is now', async () => {
      vi.mocked(GlobalsRepository.pricing).mockResolvedValue({ ...PRICING, auditPrice: 300 });
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue({
        ...REQUEST,
        promo: { code: 'EAKWTMC', percent: 33, amount: 167.5 },
      });

      expect(await AuditPaymentService.bill(TOKEN)).toMatchObject({
        promo: { code: 'EAKWTMC', percent: 33 },
        amount: 201,
      });
    });

    it('carries the requester’s phone when the request has one', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue({ ...REQUEST, phone: '(919) 555-0100' });

      expect((await AuditPaymentService.bill(TOKEN))?.requester).toEqual({
        email: 'pat@example.com',
        phone: '(919) 555-0100',
      });
    });

    // The page then says payment is unavailable; it never shows a price that cannot be charged.
    it('states no amount when the audit price cannot be charged', async () => {
      vi.mocked(GlobalsRepository.pricing).mockResolvedValue({ ...PRICING, auditPrice: 0 });

      expect(await AuditPaymentService.bill(TOKEN)).toEqual({
        businessName: 'North Carolina Pro Services',
        websiteUrl: 'https://ncpsweb.com',
        requester: { email: 'pat@example.com' },
      });
    });

    // The page says only "Payment is unavailable", so the log is where the owner finds out why.
    it('logs why the price cannot be charged', async () => {
      vi.mocked(GlobalsRepository.pricing).mockRejectedValue(new Error('database unavailable'));

      const bill = await AuditPaymentService.bill(TOKEN);

      expect({ amount: bill?.amount, logged: vi.mocked(logger.error).mock.calls[0] }).toEqual({
        amount: undefined,
        logged: ['The audit price cannot be charged; the pay page states no amount', { err: expect.any(Error) }],
      });
    });

    it('is null for a token no request carries', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(null);

      expect(await AuditPaymentService.bill(TOKEN)).toBeNull();
    });

    it('reads the request and nothing at Stripe', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue({
        ...REQUEST,
        payment: { ...REQUEST.payment, checkoutSessionId: 'cs_1' },
      });

      await AuditPaymentService.bill(TOKEN);

      expect(StripeService.retrieveCheckoutSession).not.toHaveBeenCalled();
    });
  });

  describe('recordCompletedSession', () => {
    const PAID_AT = '2026-11-08T17:05:00.000Z';

    it('writes what Stripe confirmed onto the request', async () => {
      await recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect(AuditRequestsRepository.recordPayment).toHaveBeenCalledWith('a1', {
        checkoutSessionId: 'cs_1',
        paymentIntentId: 'pi_1',
        customerId: 'cus_1',
        amount: 250,
        paidAt: PAID_AT,
      });
    });

    it('reports the payment recorded', async () => {
      expect(await recordCompletedSession(COMPLETE_SESSION, PAID_AT)).toBe('recorded');
    });

    it('emails the requester and the owner once the write succeeded', async () => {
      await recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect({
        requester: vi.mocked(EmailService.sendRequesterPaidConfirmation).mock.calls[0],
        owner: vi.mocked(EmailService.sendOwnerPaidNotification).mock.calls[0],
      }).toEqual({
        requester: [PAID_REQUEST, { amount: 250, paidAt: PAID_AT }],
        owner: [PAID_REQUEST, { amount: 250, paidAt: PAID_AT }],
      });
    });

    it('logs a failed email and still counts the payment as recorded', async () => {
      vi.mocked(EmailService.sendOwnerPaidNotification).mockRejectedValue(new Error('Resend: down'));

      const outcome = await recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect({ outcome, logged: vi.mocked(logger.error).mock.calls[0] }).toEqual({
        outcome: 'recorded',
        logged: [
          'Audit payment recorded, but an email failed',
          { auditRequestId: 'a1', errors: ['Error: Resend: down'] },
        ],
      });
    });

    // Stripe retries and may send the same event twice.
    it('records nothing twice: a request already paid is left alone, with no second email', async () => {
      vi.mocked(AuditRequestsRepository.findById).mockResolvedValue(PAID_REQUEST);

      const outcome = await recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect({
        outcome,
        writes: vi.mocked(AuditRequestsRepository.recordPayment).mock.calls.length,
        emails: vi.mocked(EmailService.sendRequesterPaidConfirmation).mock.calls.length,
      }).toEqual({ outcome: 'already-recorded', writes: 0, emails: 0 });
    });

    it('ignores a session that is not paid yet, leaving it to the async-payment event', async () => {
      const outcome = await recordCompletedSession(
        { ...COMPLETE_SESSION, payment_status: 'unpaid' } as unknown as Stripe.Checkout.Session,
        PAID_AT
      );

      expect({ outcome, writes: vi.mocked(AuditRequestsRepository.recordPayment).mock.calls.length }).toEqual({
        outcome: 'ignored',
        writes: 0,
      });
    });

    it('ignores a session that names no request', async () => {
      const outcome = await recordCompletedSession(
        { ...COMPLETE_SESSION, metadata: {} } as unknown as Stripe.Checkout.Session,
        PAID_AT
      );

      expect(outcome).toBe('ignored');
    });

    it('reports a session whose request no longer exists', async () => {
      vi.mocked(AuditRequestsRepository.findById).mockResolvedValue(null);

      expect(await recordCompletedSession(COMPLETE_SESSION, PAID_AT)).toBe('unknown-request');
    });

    it('records empty ids and a zero amount when Stripe leaves them out, rather than failing the event', async () => {
      await recordCompletedSession(
        {
          ...COMPLETE_SESSION,
          payment_intent: null,
          customer: null,
          amount_total: null,
        } as unknown as Stripe.Checkout.Session,
        PAID_AT
      );

      expect(AuditRequestsRepository.recordPayment).toHaveBeenCalledWith(
        'a1',
        expect.objectContaining({ paymentIntentId: '', customerId: '', amount: 0 })
      );
    });

    it('reads expanded Stripe objects as well as bare ids', async () => {
      await recordCompletedSession(
        {
          ...COMPLETE_SESSION,
          payment_intent: { id: 'pi_expanded' },
          customer: { id: 'cus_expanded' },
        } as unknown as Stripe.Checkout.Session,
        PAID_AT
      );

      expect(AuditRequestsRepository.recordPayment).toHaveBeenCalledWith(
        'a1',
        expect.objectContaining({ paymentIntentId: 'pi_expanded', customerId: 'cus_expanded' })
      );
    });
  });
});

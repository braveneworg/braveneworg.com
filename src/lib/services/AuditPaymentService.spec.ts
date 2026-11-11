import type Stripe from 'stripe';

import { AuditRequestsRepository } from '@/lib/repositories/AuditRequestsRepository';
import { getPayloadClient } from '@/lib/repositories/payload-client';
import { ServicesRepository } from '@/lib/repositories/ServicesRepository';
import { EmailService } from '@/lib/services/EmailService';
import { StripeService } from '@/lib/services/StripeService';

import { AuditPaymentService } from './AuditPaymentService';

vi.mock('@/lib/repositories/AuditRequestsRepository', () => ({
  AuditRequestsRepository: {
    findByPayToken: vi.fn(),
    findById: vi.fn(),
    saveCheckoutSession: vi.fn(),
    recordPayment: vi.fn(),
  },
}));
vi.mock('@/lib/repositories/payload-client', () => ({ getPayloadClient: vi.fn() }));
vi.mock('@/lib/repositories/ServicesRepository', () => ({ ServicesRepository: { findBySlug: vi.fn() } }));
vi.mock('@/lib/services/EmailService', () => ({
  EmailService: { sendRequesterPaidConfirmation: vi.fn(), sendOwnerPaidNotification: vi.fn() },
}));
vi.mock('@/lib/services/StripeService', () => ({
  StripeService: { createCheckoutSession: vi.fn(), retrieveCheckoutSession: vi.fn(), ensureCoupon: vi.fn() },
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
const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn() };

describe('AuditPaymentService', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
    vi.mocked(getPayloadClient).mockResolvedValue({ logger } as unknown as Awaited<
      ReturnType<typeof getPayloadClient>
    >);
    vi.mocked(ServicesRepository.findBySlug).mockResolvedValue({
      id: 's0',
      slug: 'website-audit',
      title: 'Website Audit',
      startingPrice: 250,
    } as Awaited<ReturnType<typeof ServicesRepository.findBySlug>>);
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
    // Decision: the charge reads the same field the owner edits for the card on /services.
    it('is the Website Audit service’s starting price', async () => {
      expect(await AuditPaymentService.price()).toBe(250);
    });

    it('refuses to charge when the service has no price, rather than charging nothing', async () => {
      vi.mocked(ServicesRepository.findBySlug).mockResolvedValue(null);

      await expect(AuditPaymentService.price()).rejects.toThrow('The Website Audit service has no starting price');
    });

    it('refuses a price that is not a positive whole number of dollars', async () => {
      vi.mocked(ServicesRepository.findBySlug).mockResolvedValue({
        id: 's0',
        slug: 'website-audit',
        title: 'Website Audit',
        startingPrice: 0,
      } as Awaited<ReturnType<typeof ServicesRepository.findBySlug>>);

      await expect(AuditPaymentService.price()).rejects.toThrow('The Website Audit service has no starting price');
    });
  });

  describe('startCheckout', () => {
    it('creates a session for the request, priced from the service, returning to its pay page', async () => {
      await AuditPaymentService.startCheckout(TOKEN);

      expect(StripeService.createCheckoutSession).toHaveBeenCalledWith({
        auditRequestId: 'a1',
        email: 'pat@example.com',
        businessName: 'North Carolina Pro Services',
        websiteUrl: 'https://ncpsweb.com',
        amount: 250,
        returnUrl: `https://www.braveneworg.com/audit/pay/${TOKEN}`,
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

  describe('status', () => {
    it('is paid once the webhook has recorded the payment', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(PAID_REQUEST);

      expect(await AuditPaymentService.status(TOKEN)).toBe('paid');
    });

    it('is unpaid before any session exists', async () => {
      expect(await AuditPaymentService.status(TOKEN)).toBe('unpaid');
    });

    it('asks Stripe about a remembered session, and is paid when Stripe says so', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue({
        ...REQUEST,
        payment: { ...REQUEST.payment, checkoutSessionId: 'cs_1' },
      });
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(COMPLETE_SESSION);

      expect(await AuditPaymentService.status(TOKEN)).toBe('paid');
    });

    it('is unknown for a token no request carries', async () => {
      vi.mocked(AuditRequestsRepository.findByPayToken).mockResolvedValue(null);

      expect(await AuditPaymentService.status(TOKEN)).toBe('unknown');
    });
  });

  describe('recordCompletedSession', () => {
    const PAID_AT = '2026-11-08T17:05:00.000Z';

    it('writes what Stripe confirmed onto the request', async () => {
      await AuditPaymentService.recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect(AuditRequestsRepository.recordPayment).toHaveBeenCalledWith('a1', {
        checkoutSessionId: 'cs_1',
        paymentIntentId: 'pi_1',
        customerId: 'cus_1',
        amount: 250,
        paidAt: PAID_AT,
      });
    });

    it('reports the payment recorded', async () => {
      expect(await AuditPaymentService.recordCompletedSession(COMPLETE_SESSION, PAID_AT)).toBe('recorded');
    });

    it('emails the requester and the owner once the write succeeded', async () => {
      await AuditPaymentService.recordCompletedSession(COMPLETE_SESSION, PAID_AT);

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

      const outcome = await AuditPaymentService.recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect({ outcome, logged: logger.error.mock.calls[0]?.[0] }).toEqual({
        outcome: 'recorded',
        logged: { auditRequestId: 'a1', errors: ['Error: Resend: down'] },
      });
    });

    // Stripe retries and may send the same event twice.
    it('records nothing twice: a request already paid is left alone, with no second email', async () => {
      vi.mocked(AuditRequestsRepository.findById).mockResolvedValue(PAID_REQUEST);

      const outcome = await AuditPaymentService.recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect({
        outcome,
        writes: vi.mocked(AuditRequestsRepository.recordPayment).mock.calls.length,
        emails: vi.mocked(EmailService.sendRequesterPaidConfirmation).mock.calls.length,
      }).toEqual({ outcome: 'already-recorded', writes: 0, emails: 0 });
    });

    it('ignores a session that is not paid yet, leaving it to the async-payment event', async () => {
      const outcome = await AuditPaymentService.recordCompletedSession(
        { ...COMPLETE_SESSION, payment_status: 'unpaid' } as unknown as Stripe.Checkout.Session,
        PAID_AT
      );

      expect({ outcome, writes: vi.mocked(AuditRequestsRepository.recordPayment).mock.calls.length }).toEqual({
        outcome: 'ignored',
        writes: 0,
      });
    });

    it('ignores a session that names no request', async () => {
      const outcome = await AuditPaymentService.recordCompletedSession(
        { ...COMPLETE_SESSION, metadata: {} } as unknown as Stripe.Checkout.Session,
        PAID_AT
      );

      expect(outcome).toBe('ignored');
    });

    it('reports a session whose request no longer exists', async () => {
      vi.mocked(AuditRequestsRepository.findById).mockResolvedValue(null);

      expect(await AuditPaymentService.recordCompletedSession(COMPLETE_SESSION, PAID_AT)).toBe('unknown-request');
    });

    it('records empty ids and a zero amount when Stripe leaves them out, rather than failing the event', async () => {
      await AuditPaymentService.recordCompletedSession(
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
      await AuditPaymentService.recordCompletedSession(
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

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type Stripe from 'stripe';

import { logger } from '@/lib/logger';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { InvoicesRepository } from '@/lib/repositories/InvoicesRepository';
import { EmailService } from '@/lib/services/EmailService';
import { PromoCodeService } from '@/lib/services/PromoCodeService';
import { StripeService } from '@/lib/services/StripeService';
import type { Invoice, SiteSetting } from '@/payload-types';

import { CheckoutService } from './CheckoutService';
import { InvoicePaymentService } from './InvoicePaymentService';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/repositories/InvoicesRepository', () => ({
  InvoicesRepository: { findByToken: vi.fn(), findById: vi.fn(), update: vi.fn() },
}));
vi.mock('@/lib/repositories/GlobalsRepository', () => ({ GlobalsRepository: { siteSettings: vi.fn() } }));
vi.mock('@/lib/services/EmailService', () => ({
  EmailService: { sendInvoiceReceipt: vi.fn(), sendInvoicePaidNotice: vi.fn() },
}));
vi.mock('@/lib/services/PromoCodeService', () => ({ PromoCodeService: { quote: vi.fn() } }));
vi.mock('@/lib/services/StripeService', () => ({
  StripeService: {
    createCheckoutSession: vi.fn(),
    retrieveCheckoutSession: vi.fn(),
    expireCheckoutSession: vi.fn(),
    ensureCoupon: vi.fn(),
  },
}));

const TOKEN = 'a'.repeat(64);
const SENDER = {
  businessName: 'Brave New Org, LLC',
  ownerName: 'Pat Owner',
  phone: '(919) 555-0100',
  email: 'web@example.com',
};
const SENT: Invoice = {
  id: 'i1',
  number: 'INV-1001',
  token: TOKEN,
  clientName: 'Casey Client',
  clientEmail: 'casey@example.com',
  lineItems: [
    { id: 'l1', description: 'Launch Site, deposit', amount: 1200, timeSpent: 6.5 },
    { id: 'l2', description: 'Online booking', amount: 375.5 },
  ],
  status: 'sent',
  dateSent: '2026-11-22T20:00:00.000Z',
  dateDue: '2026-11-29T12:00:00.000Z',
  from: SENDER,
  updatedAt: '',
  createdAt: '',
};
const DRAFT: Invoice = { ...SENT, status: 'draft', dateSent: null, from: {} };
const CANCELLED: Invoice = { ...SENT, status: 'cancelled' };
const WITH_PROMO: Invoice = { ...SENT, promo: { code: 'TWKWTMC', percent: 20 } };
const REMEMBERING: Invoice = { ...SENT, payment: { checkoutSessionId: 'cs_1' } };
const PAID_BY_STRIPE: Invoice = {
  ...SENT,
  status: 'paid',
  payment: {
    method: 'stripe',
    paidAt: '2026-11-27T21:30:00.000Z',
    amount: 1575.5,
    checkoutSessionId: 'cs_1',
    paymentIntentId: 'pi_1',
    customerId: 'cus_1',
  },
};
const PAID_BY_CHECK: Invoice = {
  ...SENT,
  status: 'paid',
  payment: { method: 'check', paidAt: '2026-11-26T12:00:00.000Z', amount: 1575.5 },
};

const session = (fields: object): Stripe.Checkout.Session => fields as unknown as Stripe.Checkout.Session;

const OPEN_SESSION = session({
  id: 'cs_1',
  status: 'open',
  payment_status: 'unpaid',
  client_secret: 'cs_1_secret',
  amount_total: 157550,
});
const NEW_SESSION = session({
  id: 'cs_2',
  status: 'open',
  payment_status: 'unpaid',
  client_secret: 'cs_2_secret',
  amount_total: 157550,
});
const EXPIRED_SESSION = session({ id: 'cs_1', status: 'expired', payment_status: 'unpaid', client_secret: null });
const PROCESSING_SESSION = session({ id: 'cs_1', status: 'complete', payment_status: 'unpaid' });
const COMPLETE_SESSION = session({
  id: 'cs_1',
  status: 'complete',
  payment_status: 'paid',
  client_secret: null,
  payment_intent: 'pi_1',
  customer: 'cus_1',
  amount_total: 157550,
  metadata: { invoiceId: 'i1' },
});

const NOW = '2026-11-25T15:00:00.000Z';

const find = (invoice: Invoice | null): void => {
  vi.mocked(InvoicesRepository.findByToken).mockResolvedValue(invoice);
  vi.mocked(InvoicesRepository.findById).mockResolvedValue(invoice);
};

/** A completed session as the webhook route hands it over: read once by the checkout module, then recorded. */
const recordCompletedSession = async (stripeSession: Stripe.Checkout.Session, paidAt: string): Promise<string> => {
  const completed = CheckoutService.completed(stripeSession, paidAt);

  return completed && 'invoiceId' in completed.owner
    ? InvoicePaymentService.recordPayment(completed.owner.invoiceId, completed.payment)
    : 'ignored';
};

describe('InvoicePaymentService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(NOW));
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.example.com');
    vi.mocked(GlobalsRepository.siteSettings).mockResolvedValue({ email: 'public@example.com' } as SiteSetting);
    find(SENT);
    vi.mocked(InvoicesRepository.update).mockImplementation(async (_id, data) => ({
      ...SENT,
      ...data,
      payment: { ...data.payment },
    }));
    vi.mocked(StripeService.createCheckoutSession).mockResolvedValue(NEW_SESSION);
    vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(OPEN_SESSION);
    vi.mocked(StripeService.expireCheckoutSession).mockResolvedValue(EXPIRED_SESSION);
    vi.mocked(StripeService.ensureCoupon).mockResolvedValue('audit-20-off');
    vi.mocked(PromoCodeService.quote).mockResolvedValue({ code: 'TWKWTMC', percent: 20, amount: 1260.4 });
    vi.mocked(EmailService.sendInvoiceReceipt).mockResolvedValue(undefined);
    vi.mocked(EmailService.sendInvoicePaidNotice).mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  describe('standing', () => {
    it('is paid for an invoice recorded as paid, without asking Stripe', async () => {
      const kind = await InvoicePaymentService.standing(PAID_BY_CHECK);

      expect({ kind, asked: vi.mocked(StripeService.retrieveCheckoutSession).mock.calls.length }).toEqual({
        kind: 'paid',
        asked: 0,
      });
    });

    it('is unpaid for an invoice nobody has started to pay', async () => {
      expect(await InvoicePaymentService.standing(SENT)).toBe('unpaid');
    });

    // The webhook can be seconds behind Checkout: the page asks Stripe about the session the invoice remembers.
    it('is paid when Stripe has the payment ahead of the webhook', async () => {
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(COMPLETE_SESSION);

      expect(await InvoicePaymentService.standing(REMEMBERING)).toBe('paid');
    });

    it('is processing when Checkout finished and the money has not settled', async () => {
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(PROCESSING_SESSION);

      expect(await InvoicePaymentService.standing(REMEMBERING)).toBe('processing');
    });
  });

  describe('startCheckout', () => {
    const opened = (): number => vi.mocked(StripeService.createCheckoutSession).mock.calls.length;

    it('answers unknown for a token no invoice carries', async () => {
      find(null);

      expect(await InvoicePaymentService.startCheckout(TOKEN)).toEqual({ kind: 'unknown' });
    });

    // A draft has no public page: to anyone holding its token it does not exist yet.
    it('answers unknown for a draft, and opens no session', async () => {
      find(DRAFT);

      expect({ answer: await InvoicePaymentService.startCheckout(TOKEN), opened: opened() }).toEqual({
        answer: { kind: 'unknown' },
        opened: 0,
      });
    });

    // Nothing can be paid on a cancelled invoice.
    it('answers cancelled for a cancelled invoice, and opens no session', async () => {
      find(CANCELLED);

      expect({ answer: await InvoicePaymentService.startCheckout(TOKEN), opened: opened() }).toEqual({
        answer: { kind: 'cancelled' },
        opened: 0,
      });
    });

    // The line a client is never charged twice on.
    it('answers paid for a paid invoice, and opens no session', async () => {
      find(PAID_BY_CHECK);

      expect({ answer: await InvoicePaymentService.startCheckout(TOKEN), opened: opened() }).toEqual({
        answer: { kind: 'paid' },
        opened: 0,
      });
    });

    it('answers paid when Stripe has the payment ahead of the webhook, and opens no second session', async () => {
      find(REMEMBERING);
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(COMPLETE_SESSION);

      expect({ answer: await InvoicePaymentService.startCheckout(TOKEN), opened: opened() }).toEqual({
        answer: { kind: 'paid' },
        opened: 0,
      });
    });

    it('answers processing while a bank payment settles, and opens no second session', async () => {
      find(REMEMBERING);
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(PROCESSING_SESSION);

      expect({ answer: await InvoicePaymentService.startCheckout(TOKEN), opened: opened() }).toEqual({
        answer: { kind: 'processing' },
        opened: 0,
      });
    });

    // One line at the total, so the receipt and the invoice agree to the cent.
    it('opens a session for the invoice’s total, returning to the invoice page', async () => {
      await InvoicePaymentService.startCheckout(TOKEN);

      expect(StripeService.createCheckoutSession).toHaveBeenCalledWith({
        owner: { invoiceId: 'i1' },
        email: 'casey@example.com',
        amount: 1575.5,
        returnUrl: `https://www.example.com/invoice/${TOKEN}`,
        promo: undefined,
        line: { name: 'Invoice INV-1001', description: 'Billed to Casey Client' },
        paymentDescription: 'Invoice INV-1001 for Casey Client',
      });
    });

    // The percent the invoice took is what Checkout charges, through the coupon for that percent.
    it('puts the invoice’s promo code on the session through the coupon for its percent', async () => {
      find(WITH_PROMO);

      await InvoicePaymentService.startCheckout(TOKEN);

      expect({
        coupon: vi.mocked(StripeService.ensureCoupon).mock.calls[0],
        promo: vi.mocked(StripeService.createCheckoutSession).mock.calls[0]?.[0].promo,
        amount: vi.mocked(StripeService.createCheckoutSession).mock.calls[0]?.[0].amount,
      }).toEqual({ coupon: [20], promo: { couponId: 'audit-20-off', code: 'TWKWTMC' }, amount: 1575.5 });
    });

    it('remembers the session on the invoice and hands back its client secret', async () => {
      const answer = await InvoicePaymentService.startCheckout(TOKEN);

      expect({ answer, remembered: vi.mocked(InvoicesRepository.update).mock.calls[0] }).toEqual({
        answer: { kind: 'checkout', clientSecret: 'cs_2_secret' },
        remembered: ['i1', { payment: { checkoutSessionId: 'cs_2' } }],
      });
    });

    it('hands back the session the invoice remembers while it is open and charges what is owed', async () => {
      find(REMEMBERING);

      expect({ answer: await InvoicePaymentService.startCheckout(TOKEN), opened: opened() }).toEqual({
        answer: { kind: 'checkout', clientSecret: 'cs_1_secret' },
        opened: 0,
      });
    });

    // A card form must never charge an amount the invoice no longer shows.
    it('closes a remembered session that charges another amount, and opens one for what is owed', async () => {
      find({ ...WITH_PROMO, payment: { checkoutSessionId: 'cs_1' } });

      const answer = await InvoicePaymentService.startCheckout(TOKEN);

      expect({ answer, expired: vi.mocked(StripeService.expireCheckoutSession).mock.calls[0] }).toEqual({
        answer: { kind: 'checkout', clientSecret: 'cs_2_secret' },
        expired: ['cs_1'],
      });
    });

    it('opens a new session in place of one that expired', async () => {
      find(REMEMBERING);
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(EXPIRED_SESSION);

      expect({
        answer: await InvoicePaymentService.startCheckout(TOKEN),
        expired: vi.mocked(StripeService.expireCheckoutSession).mock.calls.length,
      }).toEqual({ answer: { kind: 'checkout', clientSecret: 'cs_2_secret' }, expired: 0 });
    });

    it('fails rather than hand back a session with no client secret', async () => {
      vi.mocked(StripeService.createCheckoutSession).mockResolvedValue(session({ id: 'cs_3', client_secret: null }));

      await expect(InvoicePaymentService.startCheckout(TOKEN)).rejects.toThrow(
        'Checkout Session cs_3 has no client secret'
      );
    });
  });

  describe('state', () => {
    it.each([
      ['a token no invoice carries', null, 'unknown'],
      ['a draft', DRAFT, 'unknown'],
      ['a cancelled invoice', CANCELLED, 'cancelled'],
      ['a paid invoice', PAID_BY_STRIPE, 'paid'],
      ['an invoice nobody has started to pay', SENT, 'unpaid'],
    ] as const)('answers for %s', async (_, invoice, kind) => {
      find(invoice);

      expect(await InvoicePaymentService.state(TOKEN)).toEqual({ kind });
    });

    // A read only: after Checkout completes the page asks again, and only the webhook writes.
    it('reads Stripe for a remembered session, and neither opens nor writes anything', async () => {
      find(REMEMBERING);
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(COMPLETE_SESSION);

      expect({
        answer: await InvoicePaymentService.state(TOKEN),
        opened: vi.mocked(StripeService.createCheckoutSession).mock.calls.length,
        written: vi.mocked(InvoicesRepository.update).mock.calls.length,
      }).toEqual({ answer: { kind: 'paid' }, opened: 0, written: 0 });
    });
  });

  describe('closeCheckout', () => {
    it('has nothing to close on an invoice nobody has started to pay', async () => {
      const closure = await InvoicePaymentService.closeCheckout(SENT);

      expect({ closure, asked: vi.mocked(StripeService.retrieveCheckoutSession).mock.calls.length }).toEqual({
        closure: 'closed',
        asked: 0,
      });
    });

    // An open session is a card form that can still take money.
    it('expires the open session the invoice remembers', async () => {
      const closure = await InvoicePaymentService.closeCheckout(REMEMBERING);

      expect({ closure, expired: vi.mocked(StripeService.expireCheckoutSession).mock.calls[0] }).toEqual({
        closure: 'closed',
        expired: ['cs_1'],
      });
    });

    it.each([
      ['paid', COMPLETE_SESSION],
      ['on its way', PROCESSING_SESSION],
    ])('says Stripe has collected it when the payment is %s, and expires nothing', async (_, stripeSession) => {
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(stripeSession);

      const closure = await InvoicePaymentService.closeCheckout(REMEMBERING);

      expect({ closure, expired: vi.mocked(StripeService.expireCheckoutSession).mock.calls.length }).toEqual({
        closure: 'collected',
        expired: 0,
      });
    });

    it('leaves a session that already expired alone', async () => {
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(EXPIRED_SESSION);

      const closure = await InvoicePaymentService.closeCheckout(REMEMBERING);

      expect({ closure, expired: vi.mocked(StripeService.expireCheckoutSession).mock.calls.length }).toEqual({
        closure: 'closed',
        expired: 0,
      });
    });
  });

  describe('applyPromo', () => {
    const written = (): number => vi.mocked(InvoicesRepository.update).mock.calls.length;

    it.each([
      ['a token no invoice carries', null],
      ['a draft', DRAFT],
      ['a cancelled invoice', CANCELLED],
      ['a paid invoice', PAID_BY_CHECK],
    ] as const)('is closed to %s', async (_, invoice) => {
      find(invoice);

      expect({ answer: await InvoicePaymentService.applyPromo(TOKEN, 'TWKWTMC'), written: written() }).toEqual({
        answer: { kind: 'closed' },
        written: 0,
      });
    });

    // One code at most, and a code once taken is never swapped for another: where the owner placed one, the
    // client cannot enter another.
    it('is closed to an invoice that already took a code, and never asks about the new one', async () => {
      find(WITH_PROMO);

      expect({
        answer: await InvoicePaymentService.applyPromo(TOKEN, 'FFKWTMC'),
        quoted: vi.mocked(PromoCodeService.quote).mock.calls.length,
        written: written(),
      }).toEqual({ answer: { kind: 'closed' }, quoted: 0, written: 0 });
    });

    it('is closed once Stripe has collected the invoice', async () => {
      find(REMEMBERING);
      vi.mocked(StripeService.retrieveCheckoutSession).mockResolvedValue(COMPLETE_SESSION);

      expect({ answer: await InvoicePaymentService.applyPromo(TOKEN, 'TWKWTMC'), written: written() }).toEqual({
        answer: { kind: 'closed' },
        written: 0,
      });
    });

    it('asks what the code is worth against the invoice’s total', async () => {
      await InvoicePaymentService.applyPromo(TOKEN, 'tw-kwt mc');

      expect(PromoCodeService.quote).toHaveBeenCalledWith('tw-kwt mc', 1575.5);
    });

    it('answers invalid for a code that does not exist or is switched off, and writes nothing', async () => {
      vi.mocked(PromoCodeService.quote).mockResolvedValue(null);

      expect({ answer: await InvoicePaymentService.applyPromo(TOKEN, 'TWKWTMC'), written: written() }).toEqual({
        answer: { kind: 'invalid' },
        written: 0,
      });
    });

    // The Redemption: the code and its percent are fixed on the invoice, paid or not.
    it('fixes the code and its percent on the invoice', async () => {
      await InvoicePaymentService.applyPromo(TOKEN, 'TWKWTMC');

      expect(InvoicesRepository.update).toHaveBeenCalledWith('i1', { promo: { code: 'TWKWTMC', percent: 20 } });
    });

    // The page is drawn again from the stored invoice, so the answer carries nothing but that the code was taken.
    it('answers that the code was applied', async () => {
      expect(await InvoicePaymentService.applyPromo(TOKEN, 'TWKWTMC')).toEqual({ kind: 'applied' });
    });

    // A card form already open would charge the full total.
    it('closes the open card form before the amount owed changes', async () => {
      find(REMEMBERING);

      await InvoicePaymentService.applyPromo(TOKEN, 'TWKWTMC');

      expect(StripeService.expireCheckoutSession).toHaveBeenCalledWith('cs_1');
    });

    it('takes no code when the open card form cannot be closed', async () => {
      find(REMEMBERING);
      vi.mocked(StripeService.expireCheckoutSession).mockRejectedValue(new Error('Stripe: session is complete'));

      await expect(InvoicePaymentService.applyPromo(TOKEN, 'TWKWTMC')).rejects.toThrow('Stripe: session is complete');
      expect(written()).toBe(0);
    });
  });

  describe('recordCompletedSession', () => {
    const PAID_AT = '2026-11-27T21:30:00.000Z';
    const written = (): number => vi.mocked(InvoicesRepository.update).mock.calls.length;

    beforeEach(() => {
      vi.mocked(InvoicesRepository.update).mockResolvedValue(PAID_BY_STRIPE);
    });

    it('marks the invoice paid and writes what Stripe confirmed onto it', async () => {
      await recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect(InvoicesRepository.update).toHaveBeenCalledWith('i1', {
        status: 'paid',
        payment: {
          method: 'stripe',
          paidAt: PAID_AT,
          amount: 1575.5,
          checkoutSessionId: 'cs_1',
          paymentIntentId: 'pi_1',
          customerId: 'cus_1',
        },
      });
    });

    it('reports the payment recorded', async () => {
      expect(await recordCompletedSession(COMPLETE_SESSION, PAID_AT)).toBe('recorded');
    });

    it('sends the client their receipt, with the link to the invoice page', async () => {
      await recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect(vi.mocked(EmailService.sendInvoiceReceipt).mock.calls[0]).toEqual([
        expect.objectContaining({
          number: 'INV-1001',
          status: 'paid',
          payment: { method: 'stripe', paidAt: PAID_AT, amount: 1575.5 },
        }),
        { to: 'casey@example.com', url: `https://www.example.com/invoice/${TOKEN}` },
      ]);
    });

    // Decision: word that Stripe collected an invoice goes to the public email in Site settings.
    it('tells the owner at the public email, replying to the client', async () => {
      await recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect(vi.mocked(EmailService.sendInvoicePaidNotice).mock.calls[0]).toEqual([
        expect.objectContaining({ number: 'INV-1001' }),
        { to: 'public@example.com', replyTo: 'casey@example.com', amount: 1575.5, paidAt: PAID_AT },
      ]);
    });

    it('logs a failed email and still counts the payment as recorded', async () => {
      vi.mocked(EmailService.sendInvoiceReceipt).mockRejectedValue(new Error('Resend: down'));

      const outcome = await recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect({ outcome, logged: vi.mocked(logger.error).mock.calls[0] }).toEqual({
        outcome: 'recorded',
        logged: ['Invoice payment handled, but an email failed', { invoiceId: 'i1', errors: ['Error: Resend: down'] }],
      });
    });

    // Stripe retries and may send the same event twice.
    it('records nothing twice: the same session again is left alone, with no second email', async () => {
      find(PAID_BY_STRIPE);

      const outcome = await recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect({
        outcome,
        written: written(),
        receipts: vi.mocked(EmailService.sendInvoiceReceipt).mock.calls.length,
        notices: vi.mocked(EmailService.sendInvoicePaidNotice).mock.calls.length,
      }).toEqual({ outcome: 'already-recorded', written: 0, receipts: 0, notices: 0 });
    });

    // Two writers can turn an invoice paid. The owner recorded a check, and Stripe then collected the same
    // invoice: the money is real, so the invoice is left as it was and the owner is told to refund it.
    it('leaves an invoice the owner had already recorded as paid, and warns the owner', async () => {
      find(PAID_BY_CHECK);

      const outcome = await recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect({
        outcome,
        written: written(),
        receipts: vi.mocked(EmailService.sendInvoiceReceipt).mock.calls.length,
        notice: vi.mocked(EmailService.sendInvoicePaidNotice).mock.calls[0]?.[1],
      }).toEqual({
        outcome: 'not-payable',
        written: 0,
        receipts: 0,
        notice: {
          to: 'public@example.com',
          replyTo: 'casey@example.com',
          amount: 1575.5,
          paidAt: PAID_AT,
          conflict: 'paid',
        },
      });
    });

    // The owner recorded a check on an invoice that still remembers a card form, which had already expired.
    it('never takes a payment the owner recorded for Stripe’s own, whatever session the invoice remembers', async () => {
      find({ ...PAID_BY_CHECK, payment: { ...PAID_BY_CHECK.payment, checkoutSessionId: 'cs_1' } });

      expect(await recordCompletedSession(COMPLETE_SESSION, PAID_AT)).toBe('not-payable');
    });

    it('leaves a cancelled invoice cancelled, and warns the owner', async () => {
      find(CANCELLED);

      const outcome = await recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect({
        outcome,
        written: written(),
        conflict: vi.mocked(EmailService.sendInvoicePaidNotice).mock.calls[0]?.[1].conflict,
      }).toEqual({ outcome: 'not-payable', written: 0, conflict: 'cancelled' });
    });

    it('logs money collected for an invoice that was not payable', async () => {
      find(CANCELLED);

      await recordCompletedSession(COMPLETE_SESSION, PAID_AT);

      expect(vi.mocked(logger.error).mock.calls[0]).toEqual([
        'Stripe collected an invoice that was not payable',
        { invoiceId: 'i1', checkoutSessionId: 'cs_1', status: 'cancelled' },
      ]);
    });

    it('still reports not-payable when the warning cannot be sent', async () => {
      find(CANCELLED);
      vi.mocked(EmailService.sendInvoicePaidNotice).mockRejectedValue(new Error('Resend: down'));

      expect(await recordCompletedSession(COMPLETE_SESSION, PAID_AT)).toBe('not-payable');
    });

    it('ignores a session that is not paid yet, leaving it to the async-payment event', async () => {
      const outcome = await recordCompletedSession(session({ ...COMPLETE_SESSION, payment_status: 'unpaid' }), PAID_AT);

      expect({ outcome, written: written() }).toEqual({ outcome: 'ignored', written: 0 });
    });

    it('ignores a session that names no invoice', async () => {
      expect(await recordCompletedSession(session({ ...COMPLETE_SESSION, metadata: {} }), PAID_AT)).toBe('ignored');
    });

    it('reports a session whose invoice no longer exists', async () => {
      find(null);

      expect(await recordCompletedSession(COMPLETE_SESSION, PAID_AT)).toBe('unknown-invoice');
    });

    it('records empty ids and a zero amount when Stripe leaves them out, rather than failing the event', async () => {
      await recordCompletedSession(
        session({ ...COMPLETE_SESSION, payment_intent: null, customer: null, amount_total: null }),
        PAID_AT
      );

      expect(vi.mocked(InvoicesRepository.update).mock.calls[0]?.[1].payment).toMatchObject({
        paymentIntentId: '',
        customerId: '',
        amount: 0,
      });
    });

    it('reads expanded Stripe objects as well as bare ids', async () => {
      await recordCompletedSession(
        session({ ...COMPLETE_SESSION, payment_intent: { id: 'pi_expanded' }, customer: { id: 'cus_expanded' } }),
        PAID_AT
      );

      expect(vi.mocked(InvoicesRepository.update).mock.calls[0]?.[1].payment).toMatchObject({
        paymentIntentId: 'pi_expanded',
        customerId: 'cus_expanded',
      });
    });
  });
});

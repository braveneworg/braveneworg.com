/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { headers } from 'next/headers';

import { receiveSubmission } from '@/lib/lead-gate';
import { logger } from '@/lib/logger';
import { InvoicePaymentService } from '@/lib/services/InvoicePaymentService';
import { PromoRateLimiter, RateLimiter } from '@/lib/services/RateLimiter';
import { FORM_IDLE } from '@/lib/validation/form-fields';
import { invoicePaySchema } from '@/lib/validation/invoicing';

import { applyInvoicePromoCode, invoicePaymentState, startInvoiceCheckout } from './invoice-payment';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('@/lib/lead-gate', () => ({ receiveSubmission: vi.fn() }));
vi.mock('@/lib/services/InvoicePaymentService', () => ({
  InvoicePaymentService: { startCheckout: vi.fn(), state: vi.fn(), applyPromo: vi.fn() },
}));
vi.mock('@/lib/services/RateLimiter', () => ({
  RateLimiter: { check: vi.fn() },
  PromoRateLimiter: { check: vi.fn() },
}));

const TOKEN = 'a'.repeat(64);
const NOT_A_TOKEN = 'INV-1001';
const formData = new FormData();
/** What the lead gate answers for a verified press of the pay button. */
const ACCEPTED = { kind: 'accepted', data: { token: TOKEN }, verified: true } as unknown as Awaited<
  ReturnType<typeof receiveSubmission>
>;

describe('invoice payment actions', () => {
  beforeEach(() => {
    vi.mocked(headers).mockResolvedValue(new Headers({ 'x-forwarded-for': '203.0.113.7' }));
    vi.mocked(RateLimiter.check).mockReturnValue({ allowed: true });
    vi.mocked(PromoRateLimiter.check).mockReturnValue({ allowed: true });
    vi.mocked(receiveSubmission).mockResolvedValue(ACCEPTED);
    vi.mocked(InvoicePaymentService.startCheckout).mockResolvedValue({ kind: 'checkout', clientSecret: 'cs_secret' });
    vi.mocked(InvoicePaymentService.state).mockResolvedValue({ kind: 'paid' });
    vi.mocked(InvoicePaymentService.applyPromo).mockResolvedValue({ kind: 'applied' });
  });

  describe('startInvoiceCheckout', () => {
    // Turnstile is verified when the pay button is pressed, before a Checkout Session is opened: the lead gate
    // is the one place a token is checked, and a press without one is refused.
    it('puts the press through the lead gate, which refuses a visitor it cannot verify', async () => {
      await startInvoiceCheckout(FORM_IDLE, formData);

      expect(vi.mocked(receiveSubmission).mock.calls[0]).toEqual([
        formData,
        {
          schema: invoicePaySchema,
          fields: [],
          unverified: 'refuse',
          messages: {
            tooMany: 'Too many attempts from your connection. Please try again in a few minutes, or call us.',
            notAPerson: 'We could not confirm this came from a person. Please try again, or call us.',
          },
        },
      ]);
    });

    it('passes on the gate’s answer, and opens nothing, when the gate has one', async () => {
      const state = {
        success: false,
        error: 'We could not confirm this came from a person. Please try again, or call us.',
      };
      vi.mocked(receiveSubmission).mockResolvedValue({ kind: 'answered', state });

      expect({
        answer: await startInvoiceCheckout(FORM_IDLE, formData),
        opened: vi.mocked(InvoicePaymentService.startCheckout).mock.calls.length,
      }).toEqual({ answer: state, opened: 0 });
    });

    it('hands back the Checkout Session for the invoice behind the token', async () => {
      expect({
        answer: await startInvoiceCheckout(FORM_IDLE, formData),
        asked: vi.mocked(InvoicePaymentService.startCheckout).mock.calls[0],
      }).toEqual({
        answer: { success: true, payment: { kind: 'checkout', clientSecret: 'cs_secret' } },
        asked: [TOKEN],
      });
    });

    it.each([{ kind: 'paid' }, { kind: 'processing' }, { kind: 'cancelled' }] as const)(
      'passes on the payment state $kind in place of a session',
      async (payment) => {
        vi.mocked(InvoicePaymentService.startCheckout).mockResolvedValue(payment);

        expect(await startInvoiceCheckout(FORM_IDLE, formData)).toEqual({ success: true, payment });
      }
    );

    it('says the link is not valid for a token no sent invoice carries', async () => {
      vi.mocked(InvoicePaymentService.startCheckout).mockResolvedValue({ kind: 'unknown' });

      expect(await startInvoiceCheckout(FORM_IDLE, formData)).toEqual({
        success: false,
        error: 'This invoice link is not valid.',
      });
    });

    it('says payment is unavailable, and logs, when Stripe or the database fails', async () => {
      vi.mocked(InvoicePaymentService.startCheckout).mockRejectedValue(new Error('Stripe: down'));

      expect({
        answer: await startInvoiceCheckout(FORM_IDLE, formData),
        logged: vi.mocked(logger.error).mock.calls[0]?.[0],
      }).toEqual({
        answer: { success: false, error: 'Payment is unavailable right now. Please try again, or call us.' },
        logged: 'Invoice checkout failed',
      });
    });
  });

  describe('invoicePaymentState', () => {
    it('answers where the invoice’s payment stands', async () => {
      expect({
        answer: await invoicePaymentState(TOKEN),
        asked: vi.mocked(InvoicePaymentService.state).mock.calls[0],
      }).toEqual({ answer: { kind: 'paid' }, asked: [TOKEN] });
    });

    // The invoice number is shown for the client to quote, and opens nothing.
    it('answers unknown for anything that is not a token, before touching the database', async () => {
      expect({
        answer: await invoicePaymentState(NOT_A_TOKEN),
        looked: vi.mocked(InvoicePaymentService.state).mock.calls.length,
      }).toEqual({ answer: { kind: 'unknown' }, looked: 0 });
    });

    // A token is 256 random bits, but nothing should let anyone try many of them quickly.
    it('rate-limits by the visitor’s address', async () => {
      vi.mocked(RateLimiter.check).mockReturnValue({ allowed: false });

      expect({
        answer: await invoicePaymentState(TOKEN),
        key: vi.mocked(RateLimiter.check).mock.calls[0]?.[0],
        looked: vi.mocked(InvoicePaymentService.state).mock.calls.length,
      }).toEqual({
        answer: {
          kind: 'refused',
          message: 'Too many attempts from your connection. Please try again in a few minutes, or call us.',
        },
        key: '203.0.113.7',
        looked: 0,
      });
    });

    it('refuses, and logs, when Stripe or the database fails', async () => {
      vi.mocked(InvoicePaymentService.state).mockRejectedValue(new Error('Mongo: down'));

      expect({
        answer: await invoicePaymentState(TOKEN),
        logged: vi.mocked(logger.error).mock.calls[0]?.[0],
      }).toEqual({
        answer: { kind: 'refused', message: 'Payment is unavailable right now. Please try again, or call us.' },
        logged: 'Invoice payment state failed',
      });
    });
  });

  describe('applyInvoicePromoCode', () => {
    it('applies a code to the invoice behind the token', async () => {
      expect({
        result: await applyInvoicePromoCode(TOKEN, 'tw kwt mc'),
        asked: vi.mocked(InvoicePaymentService.applyPromo).mock.calls[0],
      }).toEqual({ result: { success: true }, asked: [TOKEN, 'tw kwt mc'] });
    });

    it('says a code is not valid when the promo codes refuse it', async () => {
      vi.mocked(InvoicePaymentService.applyPromo).mockResolvedValue({ kind: 'invalid' });

      expect(await applyInvoicePromoCode(TOKEN, 'FFKWTMC')).toEqual({
        success: false,
        error: 'That code is not valid.',
      });
    });

    // Paid, cancelled, or already holding a code: an invoice takes one code at most.
    it('says the invoice takes no code when it is closed to one', async () => {
      vi.mocked(InvoicePaymentService.applyPromo).mockResolvedValue({ kind: 'closed' });

      expect(await applyInvoicePromoCode(TOKEN, 'FFKWTMC')).toEqual({
        success: false,
        error: 'This invoice cannot take a promo code now.',
      });
    });

    it.each([
      ['what is not a token', NOT_A_TOKEN, 'TWKWTMC'],
      ['what is not a short string', TOKEN, { code: 'TWKWTMC' }],
    ])('refuses %s without asking the service', async (_, token, input) => {
      expect({
        result: await applyInvoicePromoCode(token, input),
        asked: vi.mocked(InvoicePaymentService.applyPromo).mock.calls.length,
      }).toEqual({ result: { success: false, error: 'That code is not valid.' }, asked: 0 });
    });

    // The Apply button is rate-limited on the promo limiter: guessing is the one attack on a code.
    it('rate-limits by the visitor’s address, on the promo limiter', async () => {
      vi.mocked(PromoRateLimiter.check).mockReturnValue({ allowed: false });

      expect({
        result: await applyInvoicePromoCode(TOKEN, 'TWKWTMC'),
        key: vi.mocked(PromoRateLimiter.check).mock.calls[0]?.[0],
        asked: vi.mocked(InvoicePaymentService.applyPromo).mock.calls.length,
      }).toEqual({
        result: { success: false, error: 'Too many tries from your connection. Please try again in a few minutes.' },
        key: '203.0.113.7',
        asked: 0,
      });
    });

    it('says the code could not be checked, and logs, when something fails', async () => {
      vi.mocked(InvoicePaymentService.applyPromo).mockRejectedValue(new Error('Stripe: session is complete'));

      expect({
        result: await applyInvoicePromoCode(TOKEN, 'TWKWTMC'),
        logged: vi.mocked(logger.error).mock.calls[0]?.[0],
      }).toEqual({
        result: { success: false, error: 'We could not apply that code right now. Please try again.' },
        logged: 'Invoice promo code failed',
      });
    });
  });
});

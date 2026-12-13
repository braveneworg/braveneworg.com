/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { NextRequest } from 'next/server';

import type Stripe from 'stripe';

import { logger } from '@/lib/logger';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { InvoicePaymentService } from '@/lib/services/InvoicePaymentService';
import { StripeService } from '@/lib/services/StripeService';

import { POST } from './route';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn(), warn: vi.fn() } }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/services/AuditPaymentService', () => ({ AuditPaymentService: { recordPayment: vi.fn() } }));
vi.mock('@/lib/services/InvoicePaymentService', () => ({ InvoicePaymentService: { recordPayment: vi.fn() } }));
vi.mock('@/lib/services/StripeService', () => ({ StripeService: { constructEvent: vi.fn() } }));

const SESSION = { id: 'cs_1', payment_status: 'paid', metadata: { auditRequestId: 'a1' } };
const INVOICE_SESSION = { id: 'cs_9', payment_status: 'paid', metadata: { invoiceId: 'i1' } };
const event = (type: string, object: object = SESSION): Stripe.Event =>
  ({ id: 'evt_1', type, created: 1_794_000_000, data: { object } }) as unknown as Stripe.Event;

const post = (body = '{"raw":true}', signature: string | null = 't=1,v1=abc'): Promise<Response> =>
  POST(
    new NextRequest('http://localhost:5120/api/stripe/webhook', {
      method: 'POST',
      body,
      headers: signature === null ? {} : { 'stripe-signature': signature },
    })
  );

describe('POST /api/stripe/webhook', () => {
  beforeEach(() => {
    vi.mocked(StripeService.constructEvent).mockReturnValue(event('checkout.session.completed'));
    vi.mocked(AuditPaymentService.recordPayment).mockResolvedValue('recorded');
    vi.mocked(InvoicePaymentService.recordPayment).mockResolvedValue('recorded');
  });

  it('verifies the raw body against the signature header', async () => {
    await post('{"raw":true}', 't=1,v1=abc');

    expect(StripeService.constructEvent).toHaveBeenCalledWith('{"raw":true}', 't=1,v1=abc');
  });

  it('records a completed session, dated from the event', async () => {
    await post();

    expect(vi.mocked(AuditPaymentService.recordPayment).mock.calls).toEqual([
      [
        'a1',
        {
          checkoutSessionId: 'cs_1',
          paymentIntentId: '',
          customerId: '',
          amount: 0,
          paidAt: '2026-11-06T21:20:00.000Z',
        },
      ],
    ]);
  });

  it('records a payment that settled later, the same way', async () => {
    vi.mocked(StripeService.constructEvent).mockReturnValue(event('checkout.session.async_payment_succeeded'));

    await post();

    expect(AuditPaymentService.recordPayment).toHaveBeenCalledOnce();
  });

  it('acknowledges with 200 once recorded', async () => {
    expect((await post()).status).toBe(200);
  });

  it('acknowledges an event type it does not handle without doing anything', async () => {
    vi.mocked(StripeService.constructEvent).mockReturnValue(event('payment_intent.created', { id: 'pi_1' }));

    expect({
      status: (await post()).status,
      recorded: vi.mocked(AuditPaymentService.recordPayment).mock.calls.length,
    }).toEqual({ status: 200, recorded: 0 });
  });

  // 400: what Stripe never signed is refused. Stripe retries a 400 like any
  // answer but a 2xx, so a real event refused here is sent again.
  it('refuses a missing signature with 400', async () => {
    expect({
      status: (await post('{}', null)).status,
      verified: vi.mocked(StripeService.constructEvent).mock.calls.length,
    }).toEqual({ status: 400, verified: 0 });
  });

  it('refuses a bad signature with 400', async () => {
    vi.mocked(StripeService.constructEvent).mockImplementation(() => {
      throw new Error('No signatures found matching the expected signature for payload');
    });

    expect((await post()).status).toBe(400);
  });

  // A real event refused here means a wrong signing secret, and nothing else would say so.
  it('logs a bad signature as an error, with the reason Stripe gave', async () => {
    const reason = new Error('No signatures found matching the expected signature for payload');

    vi.mocked(StripeService.constructEvent).mockImplementation(() => {
      throw reason;
    });
    await post();

    expect(vi.mocked(logger.error).mock.calls).toEqual([['Stripe webhook signature did not verify', { err: reason }]]);
  });

  it('logs nothing for a request with no signature at all', async () => {
    await post('{}', null);

    expect(vi.mocked(logger.error).mock.calls).toEqual([]);
  });

  // 500: Stripe retries, so a database blip is not a lost payment.
  it('answers 500 and logs when recording fails, so Stripe retries', async () => {
    vi.mocked(AuditPaymentService.recordPayment).mockRejectedValue(new Error('Mongo: down'));

    expect({ status: (await post()).status, logged: vi.mocked(logger.error).mock.calls[0]?.[0] }).toEqual({
      status: 500,
      logged: 'Stripe webhook failed',
    });
  });

  it('warns about a session whose request is gone, and still acknowledges it', async () => {
    vi.mocked(AuditPaymentService.recordPayment).mockResolvedValue('unknown-request');

    expect({ status: (await post()).status, warned: vi.mocked(logger.warn).mock.calls[0] }).toEqual({
      status: 200,
      warned: ['Stripe paid a session nothing here owns', { eventId: 'evt_1', checkoutSessionId: 'cs_1' }],
    });
  });

  // A session pays for an audit request or for an invoice, and says which by the id its metadata carries.
  describe('for a session that pays for an invoice', () => {
    beforeEach(() => {
      vi.mocked(StripeService.constructEvent).mockReturnValue(event('checkout.session.completed', INVOICE_SESSION));
    });

    it('records it on the invoice, dated from the event, and not on an audit request', async () => {
      await post();

      expect({
        invoice: vi.mocked(InvoicePaymentService.recordPayment).mock.calls[0],
        audit: vi.mocked(AuditPaymentService.recordPayment).mock.calls.length,
      }).toEqual({
        invoice: [
          'i1',
          {
            checkoutSessionId: 'cs_9',
            paymentIntentId: '',
            customerId: '',
            amount: 0,
            paidAt: '2026-11-06T21:20:00.000Z',
          },
        ],
        audit: 0,
      });
    });

    it('answers with what the record came to', async () => {
      vi.mocked(InvoicePaymentService.recordPayment).mockResolvedValue('not-payable');

      expect(await (await post()).json()).toEqual({ received: true, outcome: 'not-payable' });
    });

    it('warns about a session whose invoice is gone, and still acknowledges it', async () => {
      vi.mocked(InvoicePaymentService.recordPayment).mockResolvedValue('unknown-invoice');

      expect({ status: (await post()).status, warned: vi.mocked(logger.warn).mock.calls[0] }).toEqual({
        status: 200,
        warned: ['Stripe paid a session nothing here owns', { eventId: 'evt_1', checkoutSessionId: 'cs_9' }],
      });
    });

    it('answers 500 and logs when recording fails, so Stripe retries', async () => {
      vi.mocked(InvoicePaymentService.recordPayment).mockRejectedValue(new Error('Mongo: down'));

      expect((await post()).status).toBe(500);
    });
  });

  it.each([
    ['with no metadata at all', { id: 'cs_2', payment_status: 'paid', metadata: null }],
    // A bank debit: Checkout is complete and the money is still on its way. The later event records it.
    ['that is not paid yet', { ...SESSION, payment_status: 'unpaid' }],
  ])('ignores a session %s, and acknowledges it', async (_, object) => {
    vi.mocked(StripeService.constructEvent).mockReturnValue(event('checkout.session.completed', object));

    const response = await post();

    expect({
      status: response.status,
      body: await response.json(),
      audit: vi.mocked(AuditPaymentService.recordPayment).mock.calls.length,
      invoice: vi.mocked(InvoicePaymentService.recordPayment).mock.calls.length,
    }).toEqual({ status: 200, body: { received: true, outcome: 'ignored' }, audit: 0, invoice: 0 });
  });
});

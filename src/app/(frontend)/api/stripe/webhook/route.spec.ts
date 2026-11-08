import { NextRequest } from 'next/server';

import type Stripe from 'stripe';

import { getPayloadClient } from '@/lib/repositories/payload-client';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { StripeService } from '@/lib/services/StripeService';

import { POST } from './route';

vi.mock('@/lib/repositories/payload-client', () => ({ getPayloadClient: vi.fn() }));
vi.mock('@/lib/services/AuditPaymentService', () => ({ AuditPaymentService: { recordCompletedSession: vi.fn() } }));
vi.mock('@/lib/services/StripeService', () => ({ StripeService: { constructEvent: vi.fn() } }));

const SESSION = { id: 'cs_1', payment_status: 'paid', metadata: { auditRequestId: 'a1' } };
const event = (type: string, object: object = SESSION): Stripe.Event =>
  ({ id: 'evt_1', type, created: 1_794_000_000, data: { object } }) as unknown as Stripe.Event;
const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn() };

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
    vi.mocked(getPayloadClient).mockResolvedValue({ logger } as unknown as Awaited<
      ReturnType<typeof getPayloadClient>
    >);
    vi.mocked(StripeService.constructEvent).mockReturnValue(event('checkout.session.completed'));
    vi.mocked(AuditPaymentService.recordCompletedSession).mockResolvedValue('recorded');
  });

  it('verifies the raw body against the signature header', async () => {
    await post('{"raw":true}', 't=1,v1=abc');

    expect(StripeService.constructEvent).toHaveBeenCalledWith('{"raw":true}', 't=1,v1=abc');
  });

  it('records a completed session, dated from the event', async () => {
    await post();

    expect(AuditPaymentService.recordCompletedSession).toHaveBeenCalledWith(SESSION, '2026-11-06T21:20:00.000Z');
  });

  it('records a payment that settled later, the same way', async () => {
    vi.mocked(StripeService.constructEvent).mockReturnValue(event('checkout.session.async_payment_succeeded'));

    await post();

    expect(AuditPaymentService.recordCompletedSession).toHaveBeenCalledOnce();
  });

  it('acknowledges with 200 once recorded', async () => {
    expect((await post()).status).toBe(200);
  });

  it('acknowledges an event type it does not handle without doing anything', async () => {
    vi.mocked(StripeService.constructEvent).mockReturnValue(event('payment_intent.created', { id: 'pi_1' }));

    expect({
      status: (await post()).status,
      recorded: vi.mocked(AuditPaymentService.recordCompletedSession).mock.calls.length,
    }).toEqual({ status: 200, recorded: 0 });
  });

  // 400: Stripe does not retry what it never signed.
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

  // 500: Stripe retries, so a database blip is not a lost payment.
  it('answers 500 and logs when recording fails, so Stripe retries', async () => {
    vi.mocked(AuditPaymentService.recordCompletedSession).mockRejectedValue(new Error('Mongo: down'));

    expect({ status: (await post()).status, logged: logger.error.mock.calls[0]?.[1] }).toEqual({
      status: 500,
      logged: 'Stripe webhook failed',
    });
  });

  it('warns about a session whose request is gone, and still acknowledges it', async () => {
    vi.mocked(AuditPaymentService.recordCompletedSession).mockResolvedValue('unknown-request');

    expect({ status: (await post()).status, warned: logger.warn.mock.calls[0]?.[0] }).toEqual({
      status: 200,
      warned: { eventId: 'evt_1', checkoutSessionId: 'cs_1' },
    });
  });
});

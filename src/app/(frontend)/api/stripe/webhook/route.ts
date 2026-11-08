import type { NextRequest } from 'next/server';

import type Stripe from 'stripe';

import { getPayloadClient } from '@/lib/repositories/payload-client';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { StripeService } from '@/lib/services/StripeService';

const SIGNATURE_HEADER = 'stripe-signature';
const MILLISECONDS = 1000;

/** The events that mean a Checkout Session is paid: at once for cards, later for bank debits. */
const PAID_EVENTS: ReadonlySet<Stripe.Event['type']> = new Set([
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
]);

const log = async (level: 'error' | 'warn', details: object, message: string): Promise<void> => {
  try {
    const { logger } = await getPayloadClient();

    if (level === 'warn') {
      logger.warn(details, message);
    } else {
      logger.error(details, message);
    }
  } catch {
    // Payload is unavailable; the status code already says what happened.
  }
};

/**
 * Stripe's one way into the site, and the only writer of an Audit Request's
 * payment. The body is read raw, because the signature covers the exact
 * bytes. 400 for anything Stripe did not sign (never retried); 500 when the
 * record fails (retried); 200 once handled or for an event not handled here.
 */
export async function POST(request: NextRequest) {
  const signature = request.headers.get(SIGNATURE_HEADER);

  if (!signature) {
    return new Response('Missing signature', { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = StripeService.constructEvent(await request.text(), signature);
  } catch {
    return new Response('Invalid signature', { status: 400 });
  }

  if (!PAID_EVENTS.has(event.type)) {
    return Response.json({ received: true });
  }

  try {
    const session = event.data.object as Stripe.Checkout.Session;
    const paidAt = new Date(event.created * MILLISECONDS).toISOString();
    const outcome = await AuditPaymentService.recordCompletedSession(session, paidAt);

    if (outcome === 'unknown-request') {
      await log('warn', { eventId: event.id, checkoutSessionId: session.id }, 'Stripe paid a session no request owns');
    }

    return Response.json({ received: true, outcome });
  } catch (error) {
    await log('error', { err: error, eventId: event.id }, 'Stripe webhook failed');

    return new Response('Webhook handler failed', { status: 500 });
  }
}

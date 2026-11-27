import type { NextRequest } from 'next/server';

import type Stripe from 'stripe';

import { getPayloadClient } from '@/lib/repositories/payload-client';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { InvoicePaymentService } from '@/lib/services/InvoicePaymentService';
import { StripeService } from '@/lib/services/StripeService';
import { PAID_CHECKOUT_EVENTS } from '@/lib/stripe-webhook-events';

const SIGNATURE_HEADER = 'stripe-signature';
const MILLISECONDS = 1000;

const PAID_EVENTS: ReadonlySet<Stripe.Event['type']> = new Set(PAID_CHECKOUT_EVENTS);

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

/** The outcomes that mean the session named a document the site no longer has. */
const ORPHANED: ReadonlySet<string> = new Set(['unknown-request', 'unknown-invoice']);

/**
 * A session pays for an Audit Request or for an Invoice, and says which by
 * the id its metadata carries (`SessionOwner` in `StripeService`). Each
 * service checks its own id again and ignores a session that names nothing.
 */
const record = (session: Stripe.Checkout.Session, paidAt: string): Promise<string> =>
  session.metadata?.invoiceId
    ? InvoicePaymentService.recordCompletedSession(session, paidAt)
    : AuditPaymentService.recordCompletedSession(session, paidAt);

/**
 * Stripe's one way into the site: the only writer of an Audit Request's
 * payment, and the writer of an Invoice's when Stripe collects it. The body
 * is read raw, because the signature covers the exact bytes. 400 for
 * anything Stripe did not sign; 500 when the record fails; 200 once handled
 * or for an event not handled here. Stripe retries every answer but a 2xx,
 * a 400 as much as a 500: in live mode it sends the event again for up to
 * three days, with exponential backoff.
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
    const outcome = await record(session, paidAt);

    if (ORPHANED.has(outcome)) {
      await log(
        'warn',
        { eventId: event.id, checkoutSessionId: session.id },
        'Stripe paid a session nothing here owns'
      );
    }

    return Response.json({ received: true, outcome });
  } catch (error) {
    await log('error', { err: error, eventId: event.id }, 'Stripe webhook failed');

    return new Response('Webhook handler failed', { status: 500 });
  }
}

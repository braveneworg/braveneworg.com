/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { NextRequest } from 'next/server';

import type Stripe from 'stripe';

import { logger } from '@/lib/logger';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { InvoicePaymentService } from '@/lib/services/InvoicePaymentService';
import { StripeService } from '@/lib/services/StripeService';
import { PAID_CHECKOUT_EVENTS } from '@/lib/stripe-webhook-events';

const SIGNATURE_HEADER = 'stripe-signature';
const MILLISECONDS = 1000;

const PAID_EVENTS: ReadonlySet<Stripe.Event['type']> = new Set(PAID_CHECKOUT_EVENTS);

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
  } catch (error) {
    // Logged, since a real event refused here means a wrong signing secret.
    logger.error('Stripe webhook signature did not verify', { err: error });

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
      logger.warn('Stripe paid a session nothing here owns', {
        eventId: event.id,
        checkoutSessionId: session.id,
      });
    }

    return Response.json({ received: true, outcome });
  } catch (error) {
    logger.error('Stripe webhook failed', { err: error, eventId: event.id });

    return new Response('Webhook handler failed', { status: 500 });
  }
}

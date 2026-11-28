/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import Stripe from 'stripe';

const required = (value: string | undefined, name: string): string => {
  if (!value) {
    throw new Error(`${name} is not set`);
  }

  return value;
};

/** Built per call: the client is cheap, and nothing then holds a stale key. */
const stripe = (): Stripe => new Stripe(required(process.env.STRIPE_SECRET_KEY, 'STRIPE_SECRET_KEY'));

const CENTS = 100;

/** The promo code a payment was given, as the session carries it: the coupon for its percent, and the code for the record. */
export interface SessionPromo {
  couponId: string;
  code: string;
}

/**
 * What a session pays for: an Audit Request or an Invoice. The id rides in
 * the metadata of both the session and its Payment Intent under its own
 * name, which is how the webhook finds the document again and tells the two
 * kinds apart.
 */
export type SessionOwner = { auditRequestId: string } | { invoiceId: string };

const ownerId = (owner: SessionOwner): string => ('invoiceId' in owner ? owner.invoiceId : owner.auditRequestId);

export interface CheckoutSessionInput {
  owner: SessionOwner;
  /** Who is paying; Checkout starts with it filled in. */
  email: string;
  /** US dollars, before any promo code. */
  amount: number;
  /** The page the payment was started on, for the payment methods that leave it. */
  returnUrl: string;
  promo?: SessionPromo;
  /** The one line of the session, as the Stripe receipt shows it. */
  line: { name: string; description: string };
  /** What the payment is for, as the owner reads it in the Stripe dashboard. */
  paymentDescription: string;
}

/**
 * One embedded Checkout Session for one payment. A Customer is always
 * created so a Care Plan subscription can attach to it later. A promo code
 * keeps the line at full price and takes its percent through a coupon, so
 * the receipt shows the discount and Stripe does the arithmetic.
 */
const createCheckoutSession = async ({
  owner,
  email,
  amount,
  returnUrl,
  promo,
  line,
  paymentDescription,
}: CheckoutSessionInput): Promise<Stripe.Checkout.Session> => {
  const metadata = { ...owner, ...(promo ? { promoCode: promo.code } : {}) };

  return stripe().checkout.sessions.create({
    ui_mode: 'embedded_page',
    mode: 'payment',
    redirect_on_completion: 'if_required',
    return_url: returnUrl,
    customer_creation: 'always',
    customer_email: email,
    client_reference_id: ownerId(owner),
    metadata,
    ...(promo ? { discounts: [{ coupon: promo.couponId }] } : {}),
    line_items: [
      {
        quantity: 1,
        price_data: { currency: 'usd', unit_amount: Math.round(amount * CENTS), product_data: line },
      },
    ],
    payment_intent_data: { description: paymentDescription, metadata },
  });
};

/** The `code` stripe-node puts on the errors Stripe answers with; `undefined` for anything else. */
const stripeErrorCode = (error: unknown): string | undefined =>
  typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
    ? error.code
    : undefined;

const couponId = (percent: number): string => `audit-${percent}-off`;

/**
 * The coupon for a percent, made on first use under a fixed id so the owner
 * creates nothing in the dashboard and two requests never make two. The id
 * says "audit" because audits came first; an invoice's percent uses the same
 * coupon. A
 * `once` coupon is what a one-off payment takes; the name is what the
 * receipt shows. Two requests racing to create it both end with the one.
 */
const ensureCoupon = async (percent: number): Promise<string> => {
  const id = couponId(percent);
  const client = stripe();

  try {
    await client.coupons.retrieve(id);

    return id;
  } catch (error) {
    if (stripeErrorCode(error) !== 'resource_missing') {
      throw error;
    }
  }

  try {
    await client.coupons.create({ id, percent_off: percent, duration: 'once', name: `${percent}% off` });
  } catch (error) {
    if (stripeErrorCode(error) !== 'resource_already_exists') {
      throw error;
    }
  }

  return id;
};

const retrieveCheckoutSession = (id: string): Promise<Stripe.Checkout.Session> =>
  stripe().checkout.sessions.retrieve(id);

/**
 * Closes an open session: nobody can pay through it after. Stripe refuses
 * for a session that is no longer open, so the caller reads its status first.
 */
const expireCheckoutSession = (id: string): Promise<Stripe.Checkout.Session> => stripe().checkout.sessions.expire(id);

/**
 * Throws on a bad signature: the caller answers 400. Stripe retries a 400
 * like any answer but a 2xx, so a real event refused here (a wrong signing
 * secret) is sent again, for up to three days in live mode.
 */
const constructEvent = (rawBody: string, signature: string): Stripe.Event =>
  stripe().webhooks.constructEvent(
    rawBody,
    signature,
    required(process.env.STRIPE_WEBHOOK_SECRET, 'STRIPE_WEBHOOK_SECRET')
  );

export const StripeService = {
  createCheckoutSession,
  ensureCoupon,
  retrieveCheckoutSession,
  expireCheckoutSession,
  constructEvent,
};

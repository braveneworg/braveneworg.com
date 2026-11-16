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
const PRODUCT_NAME = 'Website Audit';

/** The promo code a request was stored with, as the session carries it: the coupon for its percent, and the code for the record. */
export interface SessionPromo {
  couponId: string;
  code: string;
}

export interface CheckoutSessionInput {
  auditRequestId: string;
  email: string;
  businessName: string;
  websiteUrl: string;
  /** US dollars, from the `auditPrice` setting in the Pricing global. */
  amount: number;
  /** The request's pay page, for the payment methods that leave the modal. */
  returnUrl: string;
  promo?: SessionPromo;
}

/**
 * One embedded Checkout Session for one Audit Request. The request id rides
 * in the metadata of both the session and its Payment Intent, which is how
 * the webhook finds the request again; a Customer is always created so a
 * Care Plan subscription can attach to it later. A promo code keeps the
 * line at full price and takes its percent through a coupon, so the receipt
 * shows the discount and Stripe does the arithmetic.
 */
const createCheckoutSession = async ({
  auditRequestId,
  email,
  businessName,
  websiteUrl,
  amount,
  returnUrl,
  promo,
}: CheckoutSessionInput): Promise<Stripe.Checkout.Session> => {
  const metadata = { auditRequestId, ...(promo ? { promoCode: promo.code } : {}) };

  return stripe().checkout.sessions.create({
    ui_mode: 'embedded_page',
    mode: 'payment',
    redirect_on_completion: 'if_required',
    return_url: returnUrl,
    customer_creation: 'always',
    customer_email: email,
    client_reference_id: auditRequestId,
    metadata,
    ...(promo ? { discounts: [{ coupon: promo.couponId }] } : {}),
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: Math.round(amount * CENTS),
          product_data: { name: PRODUCT_NAME, description: `A recorded video review of ${websiteUrl}` },
        },
      },
    ],
    payment_intent_data: { description: `Website audit for ${businessName}`, metadata },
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
 * creates nothing in the dashboard and two requests never make two. A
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

/** Throws on a bad signature: the caller answers 400 and Stripe does not retry. */
const constructEvent = (rawBody: string, signature: string): Stripe.Event =>
  stripe().webhooks.constructEvent(
    rawBody,
    signature,
    required(process.env.STRIPE_WEBHOOK_SECRET, 'STRIPE_WEBHOOK_SECRET')
  );

export const StripeService = { createCheckoutSession, ensureCoupon, retrieveCheckoutSession, constructEvent };

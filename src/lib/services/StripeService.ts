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

export interface CheckoutSessionInput {
  auditRequestId: string;
  email: string;
  businessName: string;
  websiteUrl: string;
  /** US dollars, from the Website Audit service's `startingPrice`. */
  amount: number;
  /** The request's pay page, for the payment methods that leave the modal. */
  returnUrl: string;
}

/**
 * One embedded Checkout Session for one Audit Request. The request id rides
 * in the metadata of both the session and its Payment Intent, which is how
 * the webhook finds the request again; a Customer is always created so a
 * Care Plan subscription can attach to it later.
 */
const createCheckoutSession = async ({
  auditRequestId,
  email,
  businessName,
  websiteUrl,
  amount,
  returnUrl,
}: CheckoutSessionInput): Promise<Stripe.Checkout.Session> =>
  stripe().checkout.sessions.create({
    ui_mode: 'embedded_page',
    mode: 'payment',
    redirect_on_completion: 'if_required',
    return_url: returnUrl,
    customer_creation: 'always',
    customer_email: email,
    client_reference_id: auditRequestId,
    metadata: { auditRequestId },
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
    payment_intent_data: { description: `Website audit for ${businessName}`, metadata: { auditRequestId } },
  });

const retrieveCheckoutSession = (id: string): Promise<Stripe.Checkout.Session> =>
  stripe().checkout.sessions.retrieve(id);

/** Throws on a bad signature: the caller answers 400 and Stripe does not retry. */
const constructEvent = (rawBody: string, signature: string): Stripe.Event =>
  stripe().webhooks.constructEvent(
    rawBody,
    signature,
    required(process.env.STRIPE_WEBHOOK_SECRET, 'STRIPE_WEBHOOK_SECRET')
  );

export const StripeService = { createCheckoutSession, retrieveCheckoutSession, constructEvent };

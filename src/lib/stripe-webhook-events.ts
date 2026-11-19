import type Stripe from 'stripe';

/**
 * The events that mean a Checkout Session is paid: at once for cards, later
 * for bank debits. The webhook route records these and answers 200 to every
 * other; `pnpm run stripe:listen` forwards the same list to the dev server
 * (`scripts/stripe-listen.spec.ts` holds the two together). A webhook made in
 * the Stripe dashboard has to select them by hand: `docs/stripe-setup.md`.
 */
export const PAID_CHECKOUT_EVENTS = [
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
] as const satisfies readonly Stripe.Event['type'][];

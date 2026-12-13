/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import type Stripe from 'stripe';

import { type ConfirmedPayment, sessionKind, type SettledKind } from '@/lib/checkout-session';
import type { StoredPromo } from '@/lib/promo-code';
import { type CheckoutSessionInput, type SessionOwner, StripeService } from '@/lib/services/StripeService';
import { checkoutSessionMetadataSchema } from '@/lib/validation/audit-payment';
import { invoiceSessionMetadataSchema } from '@/lib/validation/invoicing';

/**
 * How anything on the site is paid through Stripe Checkout, stated once for
 * the audit's fee and for an invoice: where a payment stands, the one
 * session a payable has open at a time, shutting it, and what a completed
 * session collected. A payable says what is its own (what it charges, where
 * it remembers its session, what "paid" writes); `AuditPaymentService` and
 * `InvoicePaymentService` are the two. Stripe's types go no further than
 * this module and `StripeService`. The words are the glossary's
 * (`GLOSSARY.md`, "Checkout", "Payable").
 */

const CENTS = 100;

/** As much of an audit request or an invoice as a payment is read from. */
export interface Payable {
  /** The site's own record says it is paid, whoever wrote that. */
  paid: boolean;
  /** The Checkout Session opened for it last, if any. */
  checkoutSessionId?: string | null;
}

/** One read of a payable's payment. The session is this module's to look at, and no caller's. */
export interface PaymentReading {
  kind: SettledKind;
  session?: Stripe.Checkout.Session;
}

/** What a new session charges and says. The promo code is the one fixed on the payable, at its percent. */
export interface NewSession extends Omit<CheckoutSessionInput, 'promo'> {
  promo?: Pick<StoredPromo, 'code' | 'percent'>;
}

export interface SessionRequest {
  /**
   * What is owed now, in US dollars. When given, an open session is handed
   * back only if it charges exactly this, and one that charges another
   * amount is shut and replaced. Left out, an open session is handed back
   * whatever it charges.
   */
  owed?: number;
  /** What a new session charges. Asked only when one has to be opened. */
  charge: () => Promise<NewSession>;
  /** Stores the new session's id on the payable, so the next read finds it. */
  remember: (checkoutSessionId: string) => Promise<unknown>;
}

/** A Checkout Session for the browser to render. */
export interface CheckoutToRender {
  kind: 'checkout';
  clientSecret: string;
}

/** Whether a payable's card form is shut (`closed`), or Stripe has the money or is settling it (`collected`). */
export type CheckoutClosure = 'closed' | 'collected';

/** What a paid session collected, and which payable it named. */
export interface CompletedCheckout {
  owner: SessionOwner;
  payment: ConfirmedPayment;
}

/**
 * Where a payable's payment stands. Its own word is taken first: paid is
 * paid. Otherwise Stripe is asked about the session it remembers, since the
 * webhook can be seconds behind Checkout. Nothing is written.
 */
const read = async ({ paid, checkoutSessionId }: Payable): Promise<PaymentReading> => {
  if (paid) {
    return { kind: 'paid' };
  }

  if (!checkoutSessionId) {
    return { kind: 'unpaid' };
  }

  const session = await StripeService.retrieveCheckoutSession(checkoutSessionId);

  return { kind: sessionKind(session), session };
};

const toRender = (session: Stripe.Checkout.Session): CheckoutToRender => {
  if (!session.client_secret) {
    throw new Error(`Checkout Session ${session.id} has no client secret`);
  }

  return { kind: 'checkout', clientSecret: session.client_secret };
};

const chargesExactly = (session: Stripe.Checkout.Session, owed: number): boolean =>
  session.amount_total === Math.round(owed * CENTS);

/**
 * One line at full price, with a promo code's percent taken through the
 * coupon: Stripe does the arithmetic and the receipt shows the discount.
 */
const open = async ({ charge, remember }: SessionRequest): Promise<Stripe.Checkout.Session> => {
  const { promo, ...session } = await charge();
  const opened = await StripeService.createCheckoutSession({
    ...session,
    promo: promo ? { couponId: await StripeService.ensureCoupon(promo.percent), code: promo.code } : undefined,
  });

  await remember(opened.id);

  return opened;
};

/**
 * The session to pay an unpaid payable through, from a reading of it: the
 * open one it remembers, or a new one where there is none, it has expired,
 * or it charges something other than what is owed. The caller has already
 * ruled out a payable that is paid or settling: that is the line nobody is
 * charged twice on.
 */
const sessionFor = async ({ session }: PaymentReading, request: SessionRequest): Promise<CheckoutToRender> => {
  if (session?.status !== 'open') {
    return toRender(await open(request));
  }

  if (request.owed === undefined || chargesExactly(session, request.owed)) {
    return toRender(session);
  }

  await StripeService.expireCheckoutSession(session.id);

  return toRender(await open(request));
};

/**
 * Shuts a payable's card form before something changes what it would charge
 * or whether it may charge at all. `collected` means Stripe has the money or
 * is settling it, and the caller must not go on. Stripe refuses to expire a
 * session that completed in the meantime, and that failure is the caller's
 * to meet: nothing has been changed yet.
 */
const close = async ({ kind, session }: PaymentReading): Promise<CheckoutClosure> => {
  if (kind !== 'unpaid') {
    return 'collected';
  }

  if (session?.status === 'open') {
    await StripeService.expireCheckoutSession(session.id);
  }

  return 'closed';
};

const idOf = (value: string | { id: string } | null): string => (typeof value === 'string' ? value : (value?.id ?? ''));

/** The payable a session's metadata names: an invoice, or else an audit request. Nothing for one that names neither. */
const ownerOf = ({ metadata }: Stripe.Checkout.Session): SessionOwner | null => {
  const invoice = invoiceSessionMetadataSchema.safeParse(metadata);

  if (invoice.success) {
    return { invoiceId: invoice.data.invoiceId };
  }

  const audit = checkoutSessionMetadataSchema.safeParse(metadata);

  return audit.success ? { auditRequestId: audit.data.auditRequestId } : null;
};

/**
 * What the webhook's session says: which payable it paid for and what was
 * collected, dated from the event. `null` for a session that is not paid
 * (a bank debit still settling) or that names nothing the site has.
 */
const completed = (session: Stripe.Checkout.Session, paidAt: string): CompletedCheckout | null => {
  const owner = session.payment_status === 'paid' ? ownerOf(session) : null;

  return owner
    ? {
        owner,
        payment: {
          checkoutSessionId: session.id,
          paymentIntentId: idOf(session.payment_intent),
          customerId: idOf(session.customer),
          amount: (session.amount_total ?? 0) / CENTS,
          paidAt,
        },
      }
    : null;
};

export const CheckoutService = { read, sessionFor, close, completed };

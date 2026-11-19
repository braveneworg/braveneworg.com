'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js';
import type { Stripe } from '@stripe/stripe-js';
// The `/pure` entry, never the bare package: importing `@stripe/stripe-js`
// adds Stripe's script to the page as a side effect, and this module is
// evaluated on every page of the site, not only where it renders. Stripe.js
// sets two cookies as soon as it runs, so it is asked for with the payment
// form and not before.
import { loadStripe } from '@stripe/stripe-js/pure';

import { auditPaymentStatus, startAuditCheckout } from '@/lib/actions/audit-checkout';
import type { FullNotice } from '@/lib/audit-capacity';
import { formatUsd } from '@/lib/format-usd';
import type { PaymentStatus } from '@/lib/services/AuditPaymentService';

import { AuditsFull } from './audits-full';
import type { WaitlistPrefill } from './waitlist-form';

/**
 * One Stripe.js load per publishable key, as Stripe asks: never inside
 * render. Called only once there is a payment form to show.
 */
const stripeLoads = new Map<string, Promise<Stripe | null>>();
const stripeFor = (publishableKey: string): Promise<Stripe | null> => {
  const existing = stripeLoads.get(publishableKey);

  if (existing) {
    return existing;
  }

  const load = loadStripe(publishableKey);
  stripeLoads.set(publishableKey, load);

  return load;
};

type View =
  | { kind: 'loading' }
  | { kind: 'checkout'; clientSecret: string }
  | { kind: 'confirming' }
  | { kind: 'paid' }
  | { kind: 'processing' }
  | { kind: 'full'; notice: FullNotice }
  | { kind: 'error'; message: string };

const INVALID_LINK = 'This payment link is not valid.';
const PAID = 'Paid. We’ll send a recorded video of your site within 2 business days.';
const PROCESSING = 'Your payment is on its way. We’ll email you as soon as it is confirmed.';

const viewFor = (status: PaymentStatus): View => {
  switch (status) {
    case 'paid':
      return { kind: 'paid' };
    case 'processing':
      return { kind: 'processing' };
    case 'unpaid':
      return { kind: 'confirming' };
    case 'unknown':
      return { kind: 'error', message: INVALID_LINK };
  }
};

/** What the waitlist form needs, should the server answer that audits are full. Plain values: a server page passes them. */
export interface WhenFull {
  turnstileSiteKey: string;
  nonce?: string;
  /** The requester's own details, so they are not typed twice. */
  prefill?: WaitlistPrefill;
}

interface AuditCheckoutProps {
  payToken: string;
  publishableKey: string;
  /** The price in US dollars, for the copy around the form. */
  amount: number;
  /** Told once, when the payment is confirmed, so the surrounding copy can change. */
  onPaid?: () => void;
  whenFull: WhenFull;
}

/**
 * Stripe's Embedded Checkout for one Audit Request. The server decides what
 * to show (a session, that the request is already paid, or that audits are
 * full and no fee is being taken); after Checkout completes the server is
 * asked again and Stripe's answer is shown. Nothing here writes: the webhook
 * records the payment.
 */
export const AuditCheckout = ({ payToken, publishableKey, amount, onPaid, whenFull }: AuditCheckoutProps) => {
  const [view, setView] = useState<View>({ kind: 'loading' });
  const told = useRef(false);
  // The parent passes a fresh `onPaid` each render; the session request must not restart for that.
  const onPaidRef = useRef(onPaid);

  useEffect(() => {
    onPaidRef.current = onPaid;
  }, [onPaid]);

  /** Shows the view and, the first time it is `paid`, tells the parent. Stable, so the effect below depends on the token alone. */
  const show = useCallback((next: View): void => {
    setView(next);

    if (next.kind === 'paid' && !told.current) {
      told.current = true;
      onPaidRef.current?.();
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    startAuditCheckout(payToken).then(({ success, data, error }) => {
      if (cancelled) {
        return;
      }

      if (!success || !data) {
        show({ kind: 'error', message: error ?? INVALID_LINK });
      } else if (data.kind === 'checkout') {
        show({ kind: 'checkout', clientSecret: data.clientSecret });
      } else if (data.kind === 'unknown') {
        show({ kind: 'error', message: INVALID_LINK });
      } else if (data.kind === 'full') {
        show({ kind: 'full', notice: data.notice });
      } else {
        show({ kind: data.kind });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [payToken, show]);

  const confirm = (): void => {
    show({ kind: 'confirming' });
    auditPaymentStatus(payToken).then(({ success, data, error }) =>
      show(success && data ? viewFor(data) : { kind: 'error', message: error ?? INVALID_LINK })
    );
  };

  switch (view.kind) {
    case 'loading':
    case 'confirming':
      return (
        <output className="text-muted block">
          {view.kind === 'loading' ? 'Loading the payment form…' : 'Confirming your payment…'}
        </output>
      );
    case 'paid':
    case 'processing':
      return (
        <output className="bg-tint text-ink block rounded-lg p-5 text-lg font-semibold">
          {view.kind === 'paid' ? PAID : PROCESSING}
        </output>
      );
    case 'full':
      return <AuditsFull heading={view.notice.heading} message={view.notice.message} {...whenFull} />;
    case 'error':
      return (
        <p role="alert" className="rounded-md border border-red-700 p-4 font-semibold text-red-700">
          {view.message}
        </p>
      );
    case 'checkout':
      return (
        <div className="flex flex-col gap-4">
          <p className="text-muted text-sm">
            {formatUsd(amount)}, one time. Card, Apple Pay, Google Pay or Link. Stripe sends your receipt.
          </p>
          <EmbeddedCheckoutProvider
            stripe={stripeFor(publishableKey)}
            options={{ fetchClientSecret: () => Promise.resolve(view.clientSecret), onComplete: confirm }}
          >
            <EmbeddedCheckout />
          </EmbeddedCheckoutProvider>
        </div>
      );
  }
};

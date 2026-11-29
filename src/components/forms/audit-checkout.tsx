/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js';

import { auditPaymentState, startAuditCheckout } from '@/lib/actions/audit-checkout';
import type { PaymentAnswer, PaymentState } from '@/lib/audit-payment';
import { formatUsd } from '@/lib/format-usd';
import { KEY_EVENTS, sendKeyEvent } from '@/lib/key-events';

import { AuditsFull } from './audits-full';
import { stripeFor } from './stripe-loader';
import type { WaitlistPrefill } from './waitlist-form';

/** What is on screen: a payment state the server answered, or one of the three things only the browser knows. */
type View =
  | Exclude<PaymentState, { kind: 'unpaid' | 'unknown' }>
  | { kind: 'loading' }
  | { kind: 'confirming' }
  | { kind: 'error'; message: string };

const INVALID_LINK = 'This payment link is not valid.';
const PAID = 'Paid. We’ll send a recorded video of your site within 2 business days.';
const PROCESSING = 'Your payment is on its way. We’ll email you as soon as it is confirmed.';

/**
 * The one place a server answer becomes a view. Four payment states are
 * shown as they are. `unpaid` is only ever the answer after Checkout has
 * completed, so it means Stripe has not caught up and the wait goes on;
 * `unknown` and a refusal are both an alert, the first in this module's
 * words and the second in the server's.
 */
const viewFor = (answer: PaymentAnswer): View => {
  switch (answer.kind) {
    case 'paid':
    case 'processing':
    case 'checkout':
    case 'full':
      return answer;
    case 'unpaid':
      return { kind: 'confirming' };
    case 'unknown':
      return { kind: 'error', message: INVALID_LINK };
    case 'refused':
      return { kind: 'error', message: answer.message };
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
 * records the payment. A payment confirmed that way is the `audit_payment`
 * key event, sent with the amount for a visitor who allowed analytics.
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

    startAuditCheckout(payToken).then((answer) => {
      if (!cancelled) {
        show(viewFor(answer));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [payToken, show]);

  // Checkout has completed on this page, so a `paid` answer here is a
  // payment just made: the one moment the payment's key event is sent. A
  // request found paid when the page loads was counted when it was paid.
  const confirm = (): void => {
    show({ kind: 'confirming' });
    auditPaymentState(payToken).then((answer) => {
      if (answer.kind === 'paid') {
        sendKeyEvent(KEY_EVENTS.auditPayment, { value: amount, currency: 'USD' });
      }

      show(viewFor(answer));
    });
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

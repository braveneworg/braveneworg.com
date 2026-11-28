/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { useEffect, useRef, useState } from 'react';

import { useRouter } from 'next/navigation';

import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js';

import { stripeFor } from '@/components/forms/stripe-loader';
import { invoicePaymentState } from '@/lib/actions/invoice-payment';
import type { InvoicePaymentAnswer, InvoicePaymentState } from '@/lib/invoicing';

/** What is on screen: a payment state the server answered, or one of the three things only the browser knows. */
type View =
  | Exclude<InvoicePaymentState, { kind: 'unpaid' | 'unknown' }>
  | { kind: 'loading' }
  | { kind: 'confirming' }
  | { kind: 'error'; message: string };

const INVALID_LINK = 'This invoice link is not valid.';
const PAID = 'Paid. Thank you. Your receipt is on its way by email.';
const PROCESSING = 'Your payment is on its way. We’ll email your receipt as soon as it is confirmed.';
const CANCELLED = 'This invoice was cancelled. Nothing can be paid on it.';

/**
 * The one place a server answer becomes a view. `unpaid` is only ever the
 * answer after Checkout has completed, so it means Stripe has not caught up
 * and the wait goes on; `unknown` and a refusal are both an alert, the first
 * in this module's words and the second in the server's. No answer at all is
 * what a bot that filled the honeypot is handed: it waits for a form that
 * never comes.
 */
const viewFor = (answer: InvoicePaymentAnswer | undefined): View => {
  switch (answer?.kind) {
    case 'paid':
    case 'processing':
    case 'checkout':
    case 'cancelled':
      return answer;
    case 'unpaid':
      return { kind: 'confirming' };
    case 'unknown':
      return { kind: 'error', message: INVALID_LINK };
    case 'refused':
      return { kind: 'error', message: answer.message };
    case undefined:
      return { kind: 'loading' };
  }
};

const ALERT = 'rounded-md border border-red-700 p-4 font-semibold text-red-700';

/** Every view but the payment form: where the payment stands, in words. */
const PaymentNote = ({ view }: { view: Exclude<View, { kind: 'checkout' }> }) => {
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
    case 'cancelled':
    case 'error':
      return (
        <p role="alert" className={ALERT}>
          {view.kind === 'cancelled' ? CANCELLED : view.message}
        </p>
      );
  }
};

interface InvoiceCheckoutProps {
  /** The invoice's token. */
  token: string;
  publishableKey: string;
  /** What the pay button's action answered: a Checkout Session to render, or that there is nothing to pay. */
  initial?: InvoicePaymentState;
  /** Told once a payment form is on the screen, so what could change its amount can be taken away. */
  onStarted?: () => void;
}

/**
 * Stripe's Embedded Checkout for one invoice, in place of the pay button
 * once the visitor is verified. The server decided what to show; after
 * Checkout completes it is asked again and Stripe's answer is shown, and
 * once that is "paid" the page is drawn again so the invoice above says so
 * too. Nothing here writes: the webhook records the payment.
 */
export const InvoiceCheckout = ({ token, publishableKey, initial, onStarted }: InvoiceCheckoutProps) => {
  const [view, setView] = useState<View>(() => viewFor(initial));
  const { refresh } = useRouter();
  const showsForm = view.kind === 'checkout';
  // The parent passes a fresh `onStarted` each render; it is told once, when the form first shows.
  const onStartedRef = useRef(onStarted);

  useEffect(() => {
    onStartedRef.current = onStarted;
  }, [onStarted]);

  useEffect(() => {
    if (showsForm) {
      onStartedRef.current?.();
    }
  }, [showsForm]);

  const confirm = (): void => {
    setView({ kind: 'confirming' });
    invoicePaymentState(token).then((answer) => {
      setView(viewFor(answer));

      if (answer.kind === 'paid') {
        refresh();
      }
    });
  };

  return view.kind === 'checkout' ? (
    <EmbeddedCheckoutProvider
      stripe={stripeFor(publishableKey)}
      options={{ fetchClientSecret: () => Promise.resolve(view.clientSecret), onComplete: confirm }}
    >
      <EmbeddedCheckout />
    </EmbeddedCheckoutProvider>
  ) : (
    <PaymentNote view={view} />
  );
};

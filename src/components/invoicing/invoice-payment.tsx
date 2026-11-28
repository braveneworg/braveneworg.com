/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { useState } from 'react';

import { LeadForm } from '@/components/forms/lead-form';
import { startInvoiceCheckout } from '@/lib/actions/invoice-payment';
import { formatUsdExact } from '@/lib/format-usd';
import { type InvoicePayInput, invoicePaySchema, type InvoicePayState } from '@/lib/validation/invoicing';

import { InvoiceCheckout } from './invoice-checkout';
import { InvoicePromoCode } from './invoice-promo-code';

interface InvoicePaymentProps {
  /** The invoice's token. */
  token: string;
  number: string;
  /** US dollars: what the pay button charges. */
  amountOwed: number;
  /** The invoice holds no promo code yet, so the client may enter one. */
  takesPromoCode: boolean;
  publishableKey: string;
  turnstileSiteKey: string;
  /** The request's CSP nonce, for the Turnstile script. */
  nonce?: string;
}

/**
 * How a sent, unpaid invoice is paid. The pay button is a form built on
 * `LeadForm`, so the press goes through the lead gate: Turnstile is verified
 * before any Checkout Session is opened, and the shell hands the widget each
 * answer so a retry carries a fresh token. The form asks the visitor for
 * nothing; it posts the invoice's token. Its "thank-you" is Stripe's payment
 * form. The promo code field stands above it, never inside it, until a
 * payment form is on the screen: a code applied then would change what that
 * form charges.
 */
export const InvoicePayment = ({
  token,
  number,
  amountOwed,
  takesPromoCode,
  publishableKey,
  turnstileSiteKey,
  nonce,
}: InvoicePaymentProps) => {
  const [started, setStarted] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      {takesPromoCode && !started ? <InvoicePromoCode token={token} /> : null}
      <LeadForm<InvoicePayInput, InvoicePayState>
        label={`Pay invoice ${number}`}
        schema={invoicePaySchema}
        action={startInvoiceCheckout}
        turnstileSiteKey={turnstileSiteKey}
        nonce={nonce}
        defaultValues={{ token }}
        className="gap-4"
        submit={{ label: `Pay ${formatUsdExact(amountOwed)}`, size: 'lg' }}
        thanks={({ payment }) => (
          <InvoiceCheckout
            token={token}
            publishableKey={publishableKey}
            initial={payment}
            onStarted={() => setStarted(true)}
          />
        )}
      >
        {({ register }) => <input type="hidden" {...register('token')} />}
      </LeadForm>
    </div>
  );
};

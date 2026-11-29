/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { type MouseEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { submitAuditRequest } from '@/lib/actions/submit-audit-request';
import type { AuditCheckoutSettings } from '@/lib/audit-payment';
import { formatUsd } from '@/lib/format-usd';
import { KEY_EVENTS } from '@/lib/key-events';
import { auditPayPath } from '@/lib/routes';
import { type AuditFormState, auditRequestSchema } from '@/lib/validation/audit-request';
import type { LeadSource } from '@/lib/validation/form-fields';

import { AuditCheckout, type WhenFull } from './audit-checkout';
import { AuditsFull } from './audits-full';
import { LeadForm, LeadFormThanks } from './lead-form';
import { PromoCodeField } from './promo-code-field';
import { PromoCodeRequestForm } from './promo-code-request-form';

interface AuditFormProps {
  /** UTM parameters and referrer, filled in on the server by the audit page. */
  source: LeadSource;
  turnstileSiteKey: string;
  nonce?: string;
  checkout?: AuditCheckoutSettings;
}

interface ThanksProps {
  payToken?: string;
  /** The amount owed for the stored request, as the action stated it. */
  amount?: number;
  checkout?: AuditCheckoutSettings;
  /** For the pay step, should the last slot go between the request and the payment. */
  whenFull: WhenFull;
}

/**
 * The request is in. With a pay token, the amount owed and Stripe
 * configured, the two-day promise waits on the payment: the button opens
 * Checkout in a modal, and is a plain link to the pay page for a browser
 * without JavaScript. No link to pay is emailed, so the message says this
 * page is where to pay. The amount is the server's and nothing else: without
 * one there is no pay button, never a price worked out here.
 */
const Thanks = ({ payToken, amount, checkout, whenFull }: ThanksProps) => {
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);

  const canPay = payToken !== undefined && amount !== undefined && checkout !== undefined;

  const openCheckout = (event: MouseEvent<HTMLAnchorElement>): void => {
    event.preventDefault();
    setPaying(true);
  };

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <LeadFormThanks className="p-6">
        {paid
          ? 'Paid. We’ll send a recorded video of your site within 2 business days.'
          : canPay
            ? `Thanks, your request is in. Pay ${formatUsd(amount)} to confirm it and we’ll send a recorded video of your site within 2 business days. Pay on this page: we don’t email a link.`
            : 'Thanks, your request is in. We’ll be in touch about the next step.'}
      </LeadFormThanks>
      {canPay && !paid ? (
        <>
          <div>
            <Button href={auditPayPath(payToken)} size="lg" variant="audit" onClick={openCheckout}>
              Pay {formatUsd(amount)} to confirm
            </Button>
          </div>
          <Dialog open={paying} onClose={() => setPaying(false)} title="Pay for your website audit">
            <AuditCheckout
              payToken={payToken}
              publishableKey={checkout.publishableKey}
              amount={amount}
              onPaid={() => setPaid(true)}
              whenFull={whenFull}
            />
          </Dialog>
        </>
      ) : null}
    </div>
  );
};

/**
 * The audit form, built on `LeadForm`. What is its own: the fields, the
 * promo code, where the visitor came from, the thank-you with its pay
 * button, and two dialogs.
 *
 * The page shows this form only while an audit slot is free, but the last
 * one can go while it is being filled in. The action then answers `full`:
 * the alert carries the owner's message and a dialog offers the waitlist,
 * started from the email and phone already typed. Both dialogs hold a form
 * of their own, so they stand beside this one, never inside it.
 */
export const AuditForm = ({ source, turnstileSiteKey, nonce, checkout }: AuditFormProps) => {
  const [requestingCode, setRequestingCode] = useState(false);
  // The `full` answer whose dialog was closed: a later one opens the dialog again.
  const [dismissed, setDismissed] = useState<AuditFormState | undefined>(undefined);

  return (
    <LeadForm
      label="Audit request"
      schema={auditRequestSchema}
      action={submitAuditRequest}
      turnstileSiteKey={turnstileSiteKey}
      nonce={nonce}
      className="max-w-xl gap-6"
      submit={{ label: 'Request a website audit', size: 'lg', variant: 'audit' }}
      keyEvent={KEY_EVENTS.auditRequest}
      thanks={({ payToken, amount }, { email, phone }) => (
        <Thanks
          payToken={payToken}
          amount={amount}
          checkout={checkout}
          whenFull={{ turnstileSiteKey, nonce, prefill: { email, phone } }}
        />
      )}
      beside={(answer, { email, phone }) => (
        <>
          <Dialog open={requestingCode} onClose={() => setRequestingCode(false)} title="Request a promo code">
            <PromoCodeRequestForm turnstileSiteKey={turnstileSiteKey} nonce={nonce} />
          </Dialog>
          {answer.full ? (
            <Dialog open={dismissed !== answer} onClose={() => setDismissed(answer)} title={answer.full.heading}>
              <AuditsFull
                message={answer.full.message}
                turnstileSiteKey={turnstileSiteKey}
                nonce={nonce}
                prefill={{ email, phone }}
              />
            </Dialog>
          ) : null}
        </>
      )}
    >
      {({ register, errors }) => (
        <>
          <Field label="Business name" error={errors.get('businessName')}>
            {(control) => <Input {...control} {...register('businessName')} autoComplete="organization" required />}
          </Field>
          <Field label="Website" hint="Your current site, like example.com." error={errors.get('websiteUrl')}>
            {(control) => (
              <Input {...control} {...register('websiteUrl')} type="url" inputMode="url" autoComplete="url" required />
            )}
          </Field>
          <Field label="Your name" error={errors.get('contactName')}>
            {(control) => <Input {...control} {...register('contactName')} autoComplete="name" required />}
          </Field>
          <Field label="Email" error={errors.get('email')}>
            {(control) => <Input {...control} {...register('email')} type="email" autoComplete="email" required />}
          </Field>
          <Field label="Phone" optional error={errors.get('phone')}>
            {(control) => <Input {...control} {...register('phone')} type="tel" autoComplete="tel" />}
          </Field>
          <Field label="What's bothering you?" optional error={errors.get('message')}>
            {(control) => <Textarea {...control} {...register('message')} />}
          </Field>
          {checkout ? (
            <PromoCodeField
              amount={checkout.amount}
              registration={register('promoCode')}
              error={errors.get('promoCode')}
              onRequestCode={() => setRequestingCode(true)}
            />
          ) : null}
          {Object.entries(source).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
        </>
      )}
    </LeadForm>
  );
};

'use client';

import { type MouseEvent, startTransition, useActionState, useEffect, useRef, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { submitAuditRequest } from '@/lib/actions/submit-audit-request';
import { formatUsd } from '@/lib/format-usd';
import { auditPayPath } from '@/lib/routes';
import {
  AUDIT_FORM_IDLE,
  type AuditRequestInput,
  auditRequestSchema,
  type AuditSource,
} from '@/lib/validation/audit-request';
import { HONEYPOT_FIELD } from '@/lib/validation/form-fields';

import { AuditCheckout } from './audit-checkout';
import { mergeFieldErrors } from './field-errors';
import { HoneypotField } from './honeypot-field';
import { PromoCodeField } from './promo-code-field';
import { PromoCodeRequestForm } from './promo-code-request-form';
import { Turnstile } from './turnstile';

/** What the pay button needs; absent when Stripe or the audit's price is not configured. */
export interface AuditCheckoutSettings {
  publishableKey: string;
  /** The audit's price in US dollars. */
  amount: number;
}

interface AuditFormProps {
  /** UTM parameters and referrer, filled in on the server by the audit page. */
  source: AuditSource;
  turnstileSiteKey: string;
  nonce?: string;
  checkout?: AuditCheckoutSettings;
}

interface ThanksProps {
  payToken?: string;
  /** The price the request was stored with, discount included; the settings' price without one. */
  amount?: number;
  checkout?: AuditCheckoutSettings;
}

/**
 * The request is in. With a pay token and Stripe configured, the two-day
 * promise waits on the payment: the button opens Checkout in a modal, and is
 * a plain link to the pay page for a browser without JavaScript. No link to
 * pay is emailed, so the message says this page is where to pay.
 */
const Thanks = ({ payToken, amount, checkout }: ThanksProps) => {
  const message = useRef<HTMLOutputElement>(null);
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);

  useEffect(() => message.current?.focus(), []);

  const canPay = payToken !== undefined && checkout !== undefined;
  const price = amount ?? checkout?.amount ?? 0;

  const openCheckout = (event: MouseEvent<HTMLAnchorElement>): void => {
    event.preventDefault();
    setPaying(true);
  };

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <output ref={message} tabIndex={-1} className="bg-tint text-ink block rounded-lg p-6 text-lg font-semibold">
        {paid
          ? 'Paid. We’ll send a recorded video of your site within 2 business days.'
          : canPay
            ? `Thanks, your request is in. Pay ${formatUsd(price)} to confirm it and we’ll send a recorded video of your site within 2 business days. Pay on this page: we don’t email a link.`
            : 'Thanks, your request is in. We’ll be in touch about the next step.'}
      </output>
      {canPay && !paid ? (
        <>
          <div>
            <Button href={auditPayPath(payToken)} size="lg" onClick={openCheckout}>
              Pay {formatUsd(price)} to confirm
            </Button>
          </div>
          <Dialog open={paying} onClose={() => setPaying(false)} title="Pay for your website audit">
            <AuditCheckout
              payToken={payToken}
              publishableKey={checkout.publishableKey}
              amount={price}
              onPaid={() => setPaid(true)}
            />
          </Dialog>
        </>
      ) : null}
    </div>
  );
};

/**
 * Posts to the server action through `<form action>`, so it works with
 * JavaScript off. With JavaScript on, the same schema checks the fields in the
 * browser first, then the form data goes to the same action.
 */
export const AuditForm = ({ source, turnstileSiteKey, nonce, checkout }: AuditFormProps) => {
  const [state, formAction, pending] = useActionState(submitAuditRequest, AUDIT_FORM_IDLE);
  const [requestingCode, setRequestingCode] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuditRequestInput>({ resolver: zodResolver(auditRequestSchema), mode: 'onTouched' });

  if (state.success) {
    return <Thanks payToken={state.payToken} amount={state.amount} checkout={checkout} />;
  }

  const send = (): void => {
    if (form.current) {
      const data = new FormData(form.current);
      startTransition(() => formAction(data));
    }
  };

  const fieldErrors = mergeFieldErrors(errors, state.fieldErrors);

  // The modal sits beside the form, not inside it: a form never nests.
  return (
    <>
      <form
        ref={form}
        action={formAction}
        onSubmit={handleSubmit(send)}
        noValidate
        aria-label="Audit request"
        className="flex max-w-xl flex-col gap-6"
      >
        {state.error ? (
          <p role="alert" className="rounded-md border border-red-700 p-4 font-semibold text-red-700">
            {state.error}
          </p>
        ) : null}
        <Field label="Business name" error={fieldErrors.get('businessName')}>
          {(control) => <Input {...control} {...register('businessName')} autoComplete="organization" required />}
        </Field>
        <Field label="Website" hint="Your current site, like example.com." error={fieldErrors.get('websiteUrl')}>
          {(control) => (
            <Input {...control} {...register('websiteUrl')} type="url" inputMode="url" autoComplete="url" required />
          )}
        </Field>
        <Field label="Your name" error={fieldErrors.get('contactName')}>
          {(control) => <Input {...control} {...register('contactName')} autoComplete="name" required />}
        </Field>
        <Field label="Email" error={fieldErrors.get('email')}>
          {(control) => <Input {...control} {...register('email')} type="email" autoComplete="email" required />}
        </Field>
        <Field label="Phone" optional error={fieldErrors.get('phone')}>
          {(control) => <Input {...control} {...register('phone')} type="tel" autoComplete="tel" />}
        </Field>
        <Field label="What's bothering you?" optional error={fieldErrors.get('message')}>
          {(control) => <Textarea {...control} {...register('message')} />}
        </Field>
        {checkout ? (
          <PromoCodeField
            amount={checkout.amount}
            registration={register('promoCode')}
            error={fieldErrors.get('promoCode')}
            onRequestCode={() => setRequestingCode(true)}
          />
        ) : null}
        {Object.entries(source).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <HoneypotField {...register(HONEYPOT_FIELD)} />
        <Turnstile siteKey={turnstileSiteKey} nonce={nonce} resetOn={state} />
        <div>
          <Button type="submit" size="lg" disabled={pending}>
            Request a website audit
          </Button>
        </div>
      </form>
      <Dialog open={requestingCode} onClose={() => setRequestingCode(false)} title="Request a promo code">
        <PromoCodeRequestForm turnstileSiteKey={turnstileSiteKey} nonce={nonce} />
      </Dialog>
    </>
  );
};

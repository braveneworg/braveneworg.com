'use client';

import { startTransition, useActionState, useEffect, useRef } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { requestPromoCode } from '@/lib/actions/request-promo-code';
import { HONEYPOT_FIELD } from '@/lib/validation/form-fields';
import {
  PROMO_REQUEST_IDLE,
  type PromoCodeRequestInput,
  promoCodeRequestSchema,
} from '@/lib/validation/promo-code-request';

import { mergeFieldErrors } from './field-errors';
import { HoneypotField } from './honeypot-field';
import { Turnstile } from './turnstile';

interface PromoCodeRequestFormProps {
  turnstileSiteKey: string;
  nonce?: string;
}

const Sent = ({ email }: { email: string }) => {
  const message = useRef<HTMLOutputElement>(null);

  useEffect(() => message.current?.focus(), []);

  return (
    <output ref={message} tabIndex={-1} className="bg-tint text-ink block rounded-lg p-5 text-lg font-semibold">
      Check your email: we sent a code to {email}.
    </output>
  );
};

/**
 * The request-a-code form inside the modal: an address and a button. The
 * same schema checks the address in the browser, then the form data goes to
 * the action through the lead gate. The email is the only delivery, so the
 * thank-you names the address it went to.
 */
export const PromoCodeRequestForm = ({ turnstileSiteKey, nonce }: PromoCodeRequestFormProps) => {
  const [state, formAction, pending] = useActionState(requestPromoCode, PROMO_REQUEST_IDLE);
  const form = useRef<HTMLFormElement>(null);
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<PromoCodeRequestInput>({ resolver: zodResolver(promoCodeRequestSchema), mode: 'onTouched' });

  if (state.success) {
    return <Sent email={getValues('email')} />;
  }

  const send = (): void => {
    if (form.current) {
      const data = new FormData(form.current);
      startTransition(() => formAction(data));
    }
  };

  const fieldErrors = mergeFieldErrors(errors, state.fieldErrors);

  return (
    <form
      ref={form}
      action={formAction}
      onSubmit={handleSubmit(send)}
      noValidate
      aria-label="Request a promo code"
      className="flex flex-col gap-5"
    >
      <p className="text-muted">We’ll email you a code for a discount off the website audit.</p>
      {state.error ? (
        <p role="alert" className="rounded-md border border-red-700 p-4 font-semibold text-red-700">
          {state.error}
        </p>
      ) : null}
      <Field label="Email" error={fieldErrors.get('email')}>
        {(control) => <Input {...control} {...register('email')} type="email" autoComplete="email" required />}
      </Field>
      <HoneypotField {...register(HONEYPOT_FIELD)} />
      <Turnstile siteKey={turnstileSiteKey} nonce={nonce} resetOn={state} />
      <div>
        <Button type="submit" disabled={pending}>
          Email me a code
        </Button>
      </div>
    </form>
  );
};

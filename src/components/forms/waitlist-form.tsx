'use client';

import { startTransition, useActionState, useEffect, useRef } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { joinWaitlist } from '@/lib/actions/join-waitlist';
import { HONEYPOT_FIELD } from '@/lib/validation/form-fields';
import { WAITLIST_IDLE, type WaitlistEntryInput, waitlistEntrySchema } from '@/lib/validation/waitlist-entry';

import { mergeFieldErrors } from './field-errors';
import { HoneypotField } from './honeypot-field';
import { Turnstile } from './turnstile';

/** What the visitor has already typed somewhere else: the audit form, before it was refused. */
export interface WaitlistPrefill {
  email?: string;
  phone?: string;
}

interface WaitlistFormProps {
  turnstileSiteKey: string;
  nonce?: string;
  prefill?: WaitlistPrefill;
}

const Joined = ({ email }: { email: string }) => {
  const message = useRef<HTMLOutputElement>(null);

  useEffect(() => message.current?.focus(), []);

  return (
    <output ref={message} tabIndex={-1} className="bg-tint text-ink block rounded-lg p-5 text-lg font-semibold">
      You’re on the waitlist. We’ll get in touch at {email} when a slot opens.
    </output>
  );
};

/**
 * The waitlist form: an address, an optional phone number and a button.
 * Posts to the server action through `<form action>`; with JavaScript on,
 * the same schema checks the fields in the browser first. The visitor is
 * sent nothing, so the message on the page is the only confirmation, and it
 * promises what the owner does: getting in touch by hand.
 */
export const WaitlistForm = ({ turnstileSiteKey, nonce, prefill }: WaitlistFormProps) => {
  const [state, formAction, pending] = useActionState(joinWaitlist, WAITLIST_IDLE);
  const form = useRef<HTMLFormElement>(null);
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<WaitlistEntryInput>({
    resolver: zodResolver(waitlistEntrySchema),
    mode: 'onTouched',
    defaultValues: { email: prefill?.email ?? '', phone: prefill?.phone ?? '' },
  });

  if (state.success) {
    return <Joined email={getValues('email')} />;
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
      aria-label="Join the waitlist"
      className="flex max-w-xl flex-col gap-5"
    >
      {state.error ? (
        <p role="alert" className="rounded-md border border-red-700 p-4 font-semibold text-red-700">
          {state.error}
        </p>
      ) : null}
      <Field label="Email" error={fieldErrors.get('email')}>
        {(control) => <Input {...control} {...register('email')} type="email" autoComplete="email" required />}
      </Field>
      <Field label="Phone" optional hint="If you would rather get a call." error={fieldErrors.get('phone')}>
        {(control) => <Input {...control} {...register('phone')} type="tel" autoComplete="tel" />}
      </Field>
      <HoneypotField {...register(HONEYPOT_FIELD)} />
      <Turnstile siteKey={turnstileSiteKey} nonce={nonce} resetOn={state} />
      <div>
        <Button type="submit" disabled={pending}>
          Join the waitlist
        </Button>
      </div>
    </form>
  );
};

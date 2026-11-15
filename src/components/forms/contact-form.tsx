'use client';

import { startTransition, useActionState, useEffect, useRef } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PhoneLink } from '@/components/ui/phone-link';
import { Textarea } from '@/components/ui/textarea';
import { sendContactMessage } from '@/lib/actions/send-contact-message';
import { CONTACT_FORM_IDLE, type ContactMessageInput, contactMessageSchema } from '@/lib/validation/contact-message';
import { HONEYPOT_FIELD } from '@/lib/validation/form-fields';

import { mergeFieldErrors } from './field-errors';
import { HoneypotField } from './honeypot-field';
import { Turnstile } from './turnstile';

interface ContactFormProps {
  turnstileSiteKey: string;
  nonce?: string;
  /** The public email, offered as the way around a failed send. */
  email: string;
  /** The phone number as displayed, offered the same way. */
  phone: string;
}

const Thanks = () => {
  const message = useRef<HTMLOutputElement>(null);

  useEffect(() => message.current?.focus(), []);

  return (
    <output ref={message} tabIndex={-1} className="bg-tint text-ink block rounded-lg p-6 text-lg font-semibold">
      Thanks. We&apos;ll reply by email.
    </output>
  );
};

const ALERT_LINK = 'underline underline-offset-4 hover:decoration-current';

/**
 * Posts to the server action through `<form action>`, so it works with
 * JavaScript off. With JavaScript on, the same schema checks the fields in the
 * browser first, then the form data goes to the same action. The email is the
 * only delivery, so every form-level error ends with the other ways to reach
 * the owner.
 */
export const ContactForm = ({ turnstileSiteKey, nonce, email, phone }: ContactFormProps) => {
  const [state, formAction, pending] = useActionState(sendContactMessage, CONTACT_FORM_IDLE);
  const form = useRef<HTMLFormElement>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactMessageInput>({ resolver: zodResolver(contactMessageSchema), mode: 'onTouched' });

  if (state.success) {
    return <Thanks />;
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
      aria-label="Contact"
      className="flex max-w-xl flex-col gap-6"
    >
      {state.error ? (
        <p role="alert" className="rounded-md border border-red-700 p-4 font-semibold text-red-700">
          {state.error} You can also email{' '}
          <a href={`mailto:${email}`} className={ALERT_LINK}>
            {email}
          </a>{' '}
          or call <PhoneLink phone={phone} className={ALERT_LINK} />.
        </p>
      ) : null}
      <Field label="Your name" error={fieldErrors.get('name')}>
        {(control) => <Input {...control} {...register('name')} autoComplete="name" required />}
      </Field>
      <Field label="Email" error={fieldErrors.get('email')}>
        {(control) => <Input {...control} {...register('email')} type="email" autoComplete="email" required />}
      </Field>
      <Field label="Phone" optional error={fieldErrors.get('phone')}>
        {(control) => <Input {...control} {...register('phone')} type="tel" autoComplete="tel" />}
      </Field>
      <Field label="How can we help?" error={fieldErrors.get('message')}>
        {(control) => <Textarea {...control} {...register('message')} required />}
      </Field>
      <HoneypotField {...register(HONEYPOT_FIELD)} />
      <Turnstile siteKey={turnstileSiteKey} nonce={nonce} resetOn={state} />
      <div>
        <Button type="submit" size="lg" disabled={pending}>
          Send message
        </Button>
      </div>
    </form>
  );
};

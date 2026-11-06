'use client';

import { startTransition, useActionState, useEffect, useRef } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { type FieldErrors, useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { submitAuditRequest } from '@/lib/actions/submit-audit-request';
import {
  AUDIT_FORM_IDLE,
  AUDIT_HONEYPOT_FIELD,
  type AuditFormState,
  type AuditRequestInput,
  auditRequestSchema,
  type AuditSource,
} from '@/lib/validation/audit-request';

import { Turnstile } from './turnstile';

interface AuditFormProps {
  /** UTM parameters and referrer, filled in on the server by the audit page. */
  source: AuditSource;
  turnstileSiteKey: string;
  nonce?: string;
}

/**
 * One message per field: the browser-side check wins, then whatever the
 * server returned (the only source when JavaScript is off).
 */
const mergeFieldErrors = (
  client: FieldErrors<AuditRequestInput>,
  server: AuditFormState['fieldErrors'] = {}
): Map<string, string> => {
  const merged = new Map<string, string>(Object.entries(server));

  Object.entries(client).forEach(([field, error]) => {
    if (typeof error?.message === 'string') {
      merged.set(field, error.message);
    }
  });

  return merged;
};

const Thanks = () => {
  const message = useRef<HTMLOutputElement>(null);

  useEffect(() => message.current?.focus(), []);

  return (
    <output ref={message} tabIndex={-1} className="bg-tint text-ink block rounded-lg p-6 text-lg font-semibold">
      Thanks. We&apos;ll send a recorded video of your site within 2 business days.
    </output>
  );
};

/**
 * Posts to the server action through `<form action>`, so it works with
 * JavaScript off. With JavaScript on, the same schema checks the fields in the
 * browser first, then the form data goes to the same action.
 */
export const AuditForm = ({ source, turnstileSiteKey, nonce }: AuditFormProps) => {
  const [state, formAction, pending] = useActionState(submitAuditRequest, AUDIT_FORM_IDLE);
  const form = useRef<HTMLFormElement>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuditRequestInput>({ resolver: zodResolver(auditRequestSchema), mode: 'onTouched' });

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
      {Object.entries(source).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {/* Honeypot: off-screen, out of the tab order and hidden from assistive technology. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={AUDIT_HONEYPOT_FIELD}>Leave this empty</label>
        <input id={AUDIT_HONEYPOT_FIELD} {...register(AUDIT_HONEYPOT_FIELD)} tabIndex={-1} autoComplete="off" />
      </div>
      <Turnstile siteKey={turnstileSiteKey} nonce={nonce} />
      <div>
        <Button type="submit" size="lg" disabled={pending}>
          Get a free website audit
        </Button>
      </div>
    </form>
  );
};

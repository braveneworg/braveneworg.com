/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { type FormEvent, type ReactNode, startTransition, useActionState, useEffect, useRef } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { type DefaultValues, type FieldValues, type Path, useForm, type UseFormRegister } from 'react-hook-form';
import type { z } from 'zod';

import { Button, type ButtonProps } from '@/components/ui/button';
import { type KeyEvent, sendKeyEvent } from '@/lib/key-events';
import { cn } from '@/lib/utils';
import { FORM_IDLE, type FormState, HONEYPOT_FIELD } from '@/lib/validation/form-fields';

import { mergeFieldErrors } from './field-errors';
import { HoneypotField } from './honeypot-field';
import { Turnstile } from './turnstile';

/** What every lead form's schema reads besides the form's own fields: the honeypot the shell renders. */
type LeadInput = FieldValues & Partial<Record<typeof HONEYPOT_FIELD, string>>;

/** What a form's fields are drawn from. */
export interface LeadFormFields<TInput extends FieldValues> {
  /** React Hook Form's `register`, for the form's own inputs. */
  register: UseFormRegister<TInput>;
  /** One message per field: the browser-side check's, or else the action's. */
  errors: Map<string, string>;
}

export interface LeadFormProps<TInput extends LeadInput, TState extends FormState<string>> {
  /** The form's accessible name. */
  label: string;
  /**
   * The schema the form's action hands the lead gate, so the browser and the
   * server check alike. It carries `leadFormFields`. Its output is `unknown`
   * on purpose: the shell never reads the parsed values, it posts the form
   * data as the browser would.
   */
  schema: z.ZodType<unknown, TInput>;
  /**
   * The form's Server Action. Its first parameter is typed as the idle
   * state, so an action whose state could not start there (one that adds a
   * required field to `FormState`) does not compile.
   */
  action: (previous: typeof FORM_IDLE, formData: FormData) => Promise<TState>;
  turnstileSiteKey: string;
  /** The request's CSP nonce, for the Turnstile script. */
  nonce?: string;
  /** What the visitor has already typed somewhere else. */
  defaultValues?: DefaultValues<TInput>;
  /** The submit button's words, and its size and variant where the form's differ. */
  submit: { label: string } & Pick<ButtonProps, 'size' | 'variant'>;
  /** The form element's gap and width. */
  className?: string;
  /** A line that opens the form, above the alert. */
  intro?: ReactNode;
  /** Said after the action's error, in the same alert: another way to reach the owner. */
  errorHelp?: ReactNode;
  /** The form's own fields. */
  children: (fields: LeadFormFields<TInput>) => ReactNode;
  /** What takes the form's place once the action succeeds, made from its answer and what was typed. */
  thanks: (answer: TState, typed: TInput) => ReactNode;
  /**
   * What stands beside the form element while the form is shown, and never
   * inside it: a form never nests, so a dialog that holds another form goes
   * here. Handed the action's last answer and what is typed.
   */
  beside?: (answer: TState, typed: TInput) => ReactNode;
  /**
   * The key event a sent form is (`KEY_EVENTS`), sent to Google Analytics
   * once the action succeeds, for a visitor who allowed analytics. A form
   * that is no conversion (the invoice's pay button) names none.
   */
  keyEvent?: KeyEvent;
}

interface LeadFormThanksProps {
  /** The message's padding. */
  className?: string;
  children: ReactNode;
}

/**
 * A thank-you: the message that takes a sent form's place. The form the
 * visitor was in is gone, so focus moves here and a screen reader reads it.
 */
export const LeadFormThanks = ({ className, children }: LeadFormThanksProps) => {
  const message = useRef<HTMLOutputElement>(null);

  useEffect(() => message.current?.focus(), []);

  return (
    <output
      ref={message}
      tabIndex={-1}
      className={cn('bg-tint text-ink block rounded-lg text-lg font-semibold', className)}
    >
      {children}
    </output>
  );
};

/**
 * The lead gate's twin in the browser: everything every lead form does
 * around its own fields. A form passes its schema, its action, its fields
 * and its thank-you.
 *
 * The form posts to the action through `<form action>`, so a post reaches
 * the action with JavaScript off. With JavaScript on, the same schema
 * checks the fields in the browser first, then the form data goes to the
 * same action. The action's error is announced in an alert and its field
 * errors are merged with the browser's. The honeypot and the Turnstile
 * widget ride along, and the
 * widget is handed each answer: Cloudflare redeems a token once, so a retry
 * needs a fresh one
 * (`docs/lessons/react-nextjs/a-spent-turnstile-token-refused-every-retry.md`).
 * The button waits while the action answers, and a success puts the form's
 * thank-you in its place and sends the form's key event, if it names one.
 */
export const LeadForm = <TInput extends LeadInput, TState extends FormState<string>>({
  label,
  schema,
  action,
  turnstileSiteKey,
  nonce,
  defaultValues,
  submit,
  className,
  intro,
  errorHelp,
  children,
  thanks,
  beside,
  keyEvent,
}: LeadFormProps<TInput, TState>) => {
  const [state, formAction, pending] = useActionState<FormState<string>, FormData>(action, FORM_IDLE);
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<TInput, unknown, unknown>({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues });
  // The state is the idle one or one the action answered. The action's type
  // has the compiler check, at each form, that the idle state is a `TState`.
  const answer = state as TState;
  const { success } = answer;

  // The conversion is the form the action accepted, not the press on its
  // button: a success never turns back, so this is sent once.
  useEffect(() => {
    if (success && keyEvent) {
      sendKeyEvent(keyEvent);
    }
  }, [success, keyEvent]);

  if (success) {
    return thanks(answer, getValues());
  }

  // With JavaScript on: the schema checks the fields, then the same form
  // data the browser would have posted goes to the action. It is read while
  // the event still names the form, before the check's first await.
  const checkThenSend = (event: FormEvent<HTMLFormElement>): Promise<void> => {
    const data = new FormData(event.currentTarget);

    return handleSubmit(() => startTransition(() => formAction(data)))(event);
  };

  return (
    <>
      <form
        action={formAction}
        onSubmit={checkThenSend}
        noValidate
        aria-label={label}
        className={cn('flex flex-col', className)}
      >
        {intro}
        {answer.error ? (
          <p role="alert" className="rounded-md border border-red-700 p-4 font-semibold text-red-700">
            {answer.error}
            {errorHelp ? <> {errorHelp}</> : null}
          </p>
        ) : null}
        {children({ register, errors: mergeFieldErrors(errors, answer.fieldErrors) })}
        {/* `LeadInput` puts the honeypot in every form's fields; TypeScript cannot follow a path into a type parameter. */}
        <HoneypotField {...register(HONEYPOT_FIELD as Path<TInput>)} />
        <Turnstile siteKey={turnstileSiteKey} nonce={nonce} resetOn={answer} />
        <div>
          <Button type="submit" size={submit.size} variant={submit.variant} disabled={pending}>
            {submit.label}
          </Button>
        </div>
      </form>
      {beside?.(answer, getValues())}
    </>
  );
};

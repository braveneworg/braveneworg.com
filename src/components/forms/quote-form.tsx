/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { type ChangeEvent, useId, useState } from 'react';

import type { UseFormRegister } from 'react-hook-form';

import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { submitQuoteRequest } from '@/lib/actions/submit-quote-request';
import { KEY_EVENTS } from '@/lib/key-events';
import { cn } from '@/lib/utils';
import type { LeadSource } from '@/lib/validation/form-fields';
import {
  countWords,
  QUOTE_MESSAGE_MAX_WORDS,
  type QuoteRequestInput,
  quoteRequestSchema,
} from '@/lib/validation/quote-request';

import { LeadForm, LeadFormThanks } from './lead-form';
import { OtherChannels } from './other-channels';

interface QuoteFormProps {
  /** UTM parameters and referrer, filled in on the server by the quote page. */
  source: LeadSource;
  turnstileSiteKey: string;
  nonce?: string;
  /** The public email, offered as the way around a failed send. */
  email: string;
  /** The phone number as displayed, offered the same way. */
  phone: string;
}

const MAX_WORDS = QUOTE_MESSAGE_MAX_WORDS.toLocaleString('en-US');

/** What a screen reader is told when the message crosses the limit, either way. Nothing until it has. */
const crossing = (over: boolean, everOver: boolean): string => {
  if (over) {
    return `Over the limit of ${MAX_WORDS} words.`;
  }

  return everOver ? `Back within the limit of ${MAX_WORDS} words.` : '';
};

interface MessageFieldProps {
  register: UseFormRegister<QuoteRequestInput>;
  error?: string;
}

/**
 * The message and its word counter. The counter counts as the visitor types
 * and never stops them: a message past the limit is kept whole, the count
 * turns to the error style, and the schema refuses the send. The count is
 * part of the textarea's description, so it is read with the field; on its
 * own it is announced only when the limit is crossed, by a line that is
 * read and not shown, and never on each key.
 */
const MessageField = ({ register, error }: MessageFieldProps) => {
  const counterId = useId();
  const [words, setWords] = useState(0);
  const [everOver, setEverOver] = useState(false);
  const { onChange, ...field } = register('message');
  const over = words > QUOTE_MESSAGE_MAX_WORDS;

  const count = (event: ChangeEvent<HTMLTextAreaElement>): Promise<boolean | void> => {
    const typed = countWords(event.target.value);

    setWords(typed);
    setEverOver((already) => already || typed > QUOTE_MESSAGE_MAX_WORDS);

    return onChange(event);
  };

  return (
    <Field
      label="How may we assist you?"
      hint="Provide as much detail as possible, and we will be in touch soon!"
      error={error}
    >
      {(control) => (
        <>
          <Textarea
            {...control}
            {...field}
            onChange={count}
            aria-describedby={[control['aria-describedby'], counterId].filter(Boolean).join(' ')}
            rows={8}
            required
          />
          <p id={counterId} className={cn('text-sm', over ? 'font-semibold text-red-700' : 'text-muted')}>
            {words.toLocaleString('en-US')} of {MAX_WORDS} words
          </p>
          <output className="sr-only">{crossing(over, everOver)}</output>
        </>
      )}
    </Field>
  );
};

/**
 * The quote form, built on `LeadForm`: who the visitor is, how to reach
 * them, the website they have if they have one, and what they want in
 * their own words. The request is stored and the owner replies by hand, so
 * the thank-you promises "soon" and no time. Every form-level error ends
 * with the other ways to reach the owner.
 */
export const QuoteForm = ({ source, turnstileSiteKey, nonce, email, phone }: QuoteFormProps) => (
  <LeadForm
    label="Request a quote"
    schema={quoteRequestSchema}
    action={submitQuoteRequest}
    turnstileSiteKey={turnstileSiteKey}
    nonce={nonce}
    className="max-w-xl gap-6"
    submit={{ label: 'Send request', size: 'lg', variant: 'primary' }}
    keyEvent={KEY_EVENTS.quoteRequest}
    errorHelp={<OtherChannels email={email} phone={phone} />}
    thanks={() => (
      <LeadFormThanks className="p-6">Thanks. We have your request and will be in touch soon.</LeadFormThanks>
    )}
  >
    {({ register, errors }) => (
      <>
        <div className="grid gap-6 md:grid-cols-2">
          <Field label="First name" error={errors.get('firstName')}>
            {(control) => <Input {...control} {...register('firstName')} autoComplete="given-name" required />}
          </Field>
          <Field label="Last name" error={errors.get('lastName')}>
            {(control) => <Input {...control} {...register('lastName')} autoComplete="family-name" required />}
          </Field>
        </div>
        <Field label="Phone" optional error={errors.get('phone')}>
          {(control) => <Input {...control} {...register('phone')} type="tel" autoComplete="tel" />}
        </Field>
        <Field label="Email" error={errors.get('email')}>
          {(control) => <Input {...control} {...register('email')} type="email" autoComplete="email" required />}
        </Field>
        <Field label="Existing website" optional error={errors.get('website')}>
          {(control) => (
            <Input {...control} {...register('website')} inputMode="url" autoComplete="url" autoCapitalize="none" />
          )}
        </Field>
        <MessageField register={register} error={errors.get('message')} />
        {Object.entries(source).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
      </>
    )}
  </LeadForm>
);

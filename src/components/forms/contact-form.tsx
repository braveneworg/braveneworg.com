/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { sendContactMessage } from '@/lib/actions/send-contact-message';
import { KEY_EVENTS } from '@/lib/key-events';
import { contactMessageSchema } from '@/lib/validation/contact-message';

import { LeadForm, LeadFormThanks } from './lead-form';
import { OtherChannels } from './other-channels';

interface ContactFormProps {
  turnstileSiteKey: string;
  nonce?: string;
  /** The public email, offered as the way around a failed send. */
  email: string;
  /** The phone number as displayed, offered the same way. */
  phone: string;
}

/**
 * The contact form, built on `LeadForm`. The email is the only delivery, so
 * every form-level error ends with the other ways to reach the owner.
 */
export const ContactForm = ({ turnstileSiteKey, nonce, email, phone }: ContactFormProps) => (
  <LeadForm
    label="Contact"
    schema={contactMessageSchema}
    action={sendContactMessage}
    turnstileSiteKey={turnstileSiteKey}
    nonce={nonce}
    className="max-w-xl gap-6"
    submit={{ label: 'Send message', size: 'lg' }}
    keyEvent={KEY_EVENTS.contactMessage}
    errorHelp={<OtherChannels email={email} phone={phone} />}
    thanks={() => <LeadFormThanks className="p-6">Thanks. We&apos;ll reply by email.</LeadFormThanks>}
  >
    {({ register, errors }) => (
      <>
        <Field label="Your name" error={errors.get('name')}>
          {(control) => <Input {...control} {...register('name')} autoComplete="name" required />}
        </Field>
        <Field label="Email" error={errors.get('email')}>
          {(control) => <Input {...control} {...register('email')} type="email" autoComplete="email" required />}
        </Field>
        <Field label="Phone" optional error={errors.get('phone')}>
          {(control) => <Input {...control} {...register('phone')} type="tel" autoComplete="tel" />}
        </Field>
        <Field label="How can we help?" error={errors.get('message')}>
          {(control) => <Textarea {...control} {...register('message')} required />}
        </Field>
      </>
    )}
  </LeadForm>
);

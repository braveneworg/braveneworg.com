/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { joinWaitlist } from '@/lib/actions/join-waitlist';
import { KEY_EVENTS } from '@/lib/key-events';
import { waitlistEntrySchema } from '@/lib/validation/waitlist-entry';

import { LeadForm, LeadFormThanks } from './lead-form';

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

/**
 * The waitlist form, built on `LeadForm`: an address, an optional phone
 * number and a button. The visitor is sent nothing, so the message on the
 * page is the only confirmation, and it promises what the owner does:
 * getting in touch by hand.
 */
export const WaitlistForm = ({ turnstileSiteKey, nonce, prefill }: WaitlistFormProps) => (
  <LeadForm
    label="Join the waitlist"
    schema={waitlistEntrySchema}
    action={joinWaitlist}
    turnstileSiteKey={turnstileSiteKey}
    nonce={nonce}
    defaultValues={{ email: prefill?.email ?? '', phone: prefill?.phone ?? '' }}
    className="max-w-xl gap-5"
    submit={{ label: 'Join the waitlist' }}
    keyEvent={KEY_EVENTS.waitlist}
    thanks={(_answer, { email }) => (
      <LeadFormThanks className="p-5">
        You’re on the waitlist. We’ll get in touch at {email} when a slot opens.
      </LeadFormThanks>
    )}
  >
    {({ register, errors }) => (
      <>
        <Field label="Email" error={errors.get('email')}>
          {(control) => <Input {...control} {...register('email')} type="email" autoComplete="email" required />}
        </Field>
        <Field label="Phone" optional hint="If you would rather get a call." error={errors.get('phone')}>
          {(control) => <Input {...control} {...register('phone')} type="tel" autoComplete="tel" />}
        </Field>
      </>
    )}
  </LeadForm>
);

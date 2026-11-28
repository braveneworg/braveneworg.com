/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { requestPromoCode } from '@/lib/actions/request-promo-code';
import { KEY_EVENTS } from '@/lib/key-events';
import { promoCodeRequestSchema } from '@/lib/validation/promo-code-request';

import { LeadForm, LeadFormThanks } from './lead-form';

interface PromoCodeRequestFormProps {
  turnstileSiteKey: string;
  nonce?: string;
}

/**
 * The request-a-code form inside the modal, built on `LeadForm`: a line
 * that says what sending it gets, an address and a button. The email is the
 * only delivery, so the thank-you names the address it went to.
 */
export const PromoCodeRequestForm = ({ turnstileSiteKey, nonce }: PromoCodeRequestFormProps) => (
  <LeadForm
    label="Request a promo code"
    schema={promoCodeRequestSchema}
    action={requestPromoCode}
    turnstileSiteKey={turnstileSiteKey}
    nonce={nonce}
    className="gap-5"
    intro={<p className="text-muted">We’ll email you a code for a discount off the website audit.</p>}
    submit={{ label: 'Email me a code' }}
    keyEvent={KEY_EVENTS.promoCodeRequest}
    thanks={(_answer, { email }) => (
      <LeadFormThanks className="p-5">Check your email: we sent a code to {email}.</LeadFormThanks>
    )}
  >
    {({ register, errors }) => (
      <Field label="Email" error={errors.get('email')}>
        {(control) => <Input {...control} {...register('email')} type="email" autoComplete="email" required />}
      </Field>
    )}
  </LeadForm>
);

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { z } from 'zod';

import { emailField, type FormState, leadFormFields } from './form-fields';

/** The request-a-code form: an address, and the fields every lead form carries. */
export const promoCodeRequestSchema = z.object({
  email: emailField,
  ...leadFormFields,
});

export type PromoCodeRequestInput = z.input<typeof promoCodeRequestSchema>;
export type PromoCodeRequestSubmission = z.output<typeof promoCodeRequestSchema>;

/** The fields the form shows, so only their errors are returned to it. */
export const PROMO_REQUEST_FIELDS = ['email'] as const;

export type PromoRequestField = (typeof PROMO_REQUEST_FIELDS)[number];

/** What the server action returns to the form. */
export type PromoCodeRequestFormState = FormState<PromoRequestField>;

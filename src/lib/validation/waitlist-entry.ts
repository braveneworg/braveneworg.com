/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { z } from 'zod';

import { emailField, type FormState, leadFormFields, optionalText } from './form-fields';

/**
 * The waitlist form: an address, a phone number if the visitor wants a call,
 * and the fields every lead form carries. The address is stored in lower
 * case, because a repeat entry is found by it. One schema for the
 * browser-side check and the server action.
 */
export const waitlistEntrySchema = z.object({
  email: emailField.transform((value) => value.toLowerCase()),
  phone: optionalText(40),
  ...leadFormFields,
});

export type WaitlistEntryInput = z.input<typeof waitlistEntrySchema>;
export type WaitlistSubmission = z.output<typeof waitlistEntrySchema>;

/** The fields the form shows, so only their errors are returned to it. */
export const WAITLIST_FIELDS = ['email', 'phone'] as const;

export type WaitlistField = (typeof WAITLIST_FIELDS)[number];

/** What the server action returns to the form. */
export type WaitlistFormState = FormState<WaitlistField>;

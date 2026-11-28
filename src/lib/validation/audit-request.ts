/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { z } from 'zod';

import type { FullNotice } from '@/lib/audit-capacity';

import {
  emailField,
  type FormState,
  leadFormFields,
  leadSourceFields,
  optionalText,
  requiredText,
  requiredWebsite,
} from './form-fields';
import { promoCodeField } from './promo-code';

/** One schema for the browser-side check and the server action. */
export const auditRequestSchema = z.object({
  businessName: requiredText('Enter your business name.', 200),
  websiteUrl: requiredWebsite('Enter your website address.'),
  contactName: requiredText('Enter your name.', 200),
  email: emailField,
  phone: optionalText(40),
  message: optionalText(2000),
  promoCode: promoCodeField,
  ...leadFormFields,
  ...leadSourceFields,
});

export type AuditRequestInput = z.input<typeof auditRequestSchema>;
export type AuditRequest = z.output<typeof auditRequestSchema>;

/** The fields the form shows, so only their errors are returned to it. */
export const AUDIT_FIELDS = [
  'businessName',
  'websiteUrl',
  'contactName',
  'email',
  'phone',
  'message',
  'promoCode',
] as const;

export type AuditField = (typeof AUDIT_FIELDS)[number];

/** What the server action returns to the form. */
export interface AuditFormState extends FormState<AuditField> {
  /** On success: the key to the stored request's payment, for the pay button. */
  payToken?: string;
  /** On success: the amount owed for the stored request, in US dollars. */
  amount?: number;
  /** On a refusal because audits are full: the owner's wording, for the waitlist dialog. Nothing was stored. */
  full?: FullNotice;
}

/** The fields of a stored request that the two audit emails show. */
export interface AuditEmailRequest {
  businessName: string;
  websiteUrl: string;
  contactName: string;
  email: string;
  phone?: string | null;
  message?: string | null;
}

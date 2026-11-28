/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { z } from 'zod';

import { type InvoicePaymentState, RECORDED_METHODS } from '@/lib/invoicing';
import { payTokenSchema } from '@/lib/validation/audit-payment';
import { type FormState, leadFormFields } from '@/lib/validation/form-fields';

// Same reason as `form-fields.ts`: Zod 4 would probe `eval`, which the CSP refuses.
z.config({ jitless: true });

/**
 * The key to an invoice's or an estimate's page: 32 random bytes as hex,
 * given when the draft is created, the same shape as an audit's pay token.
 * Only the emailed link carries it. The number is not a key and opens
 * nothing.
 */
export const documentTokenSchema = payTokenSchema;

/** What an invoice's Checkout Session carries back to the webhook: which invoice it pays for. */
export const invoiceSessionMetadataSchema = z.object({ invoiceId: z.string().min(1) });

/**
 * What the pay button on the invoice page posts: which invoice, and the
 * honeypot and Turnstile token every gated form carries. One schema for the
 * browser-side check and the server action.
 */
export const invoicePaySchema = z.object({ token: documentTokenSchema, ...leadFormFields });

export type InvoicePayInput = z.input<typeof invoicePaySchema>;
export type InvoicePaySubmission = z.output<typeof invoicePaySchema>;

/** The pay form shows no field of its own, so no field error is ever returned to it. */
export const INVOICE_PAY_FIELDS = [] as const;

/**
 * What the pay button's action returns to the form: a refusal in words, or
 * success with where the invoice's payment stands (a Checkout Session to
 * render, or that there is nothing to pay).
 */
export interface InvoicePayState extends FormState<never> {
  payment?: InvoicePaymentState;
}

/** A document id as the database gives it: 24 hex characters. A string only, so no query can stand in for one. */
const documentIdSchema = z.string().regex(/^[a-f0-9]{24}$/, 'Not a document id.');

const documentKindSchema = z.enum(['invoice', 'estimate']);

/** An address the owner corrects on sending again. Empty is "the one it has". */
const correctedEmailSchema = z
  .string()
  .trim()
  .max(320)
  .optional()
  .transform((value) => value || undefined)
  .pipe(z.email().optional());

/**
 * What the owner may ask of an invoice or an estimate from the admin, one
 * shape per action. The Server Action parses everything it is posted with
 * this before it does anything: a payment by Stripe is not among the methods,
 * since that one is the webhook's to record.
 */
export const invoicingActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('send'), kind: documentKindSchema, id: documentIdSchema }),
  z.object({
    action: z.literal('send-again'),
    kind: documentKindSchema,
    id: documentIdSchema,
    email: correctedEmailSchema,
  }),
  z.object({ action: z.literal('cancel'), kind: documentKindSchema, id: documentIdSchema }),
  z.object({ action: z.literal('duplicate'), kind: documentKindSchema, id: documentIdSchema }),
  z.object({
    action: z.literal('record-payment'),
    id: documentIdSchema,
    method: z.enum(RECORDED_METHODS),
    /** The day the money arrived, `YYYY-MM-DD`. */
    day: z.iso.date(),
  }),
  z.object({ action: z.literal('invoice-from-estimate'), id: documentIdSchema }),
]);

export type InvoicingActionInput = z.input<typeof invoicingActionSchema>;
export type InvoicingAction = z.output<typeof invoicingActionSchema>;

import { z } from 'zod';

import type { InvoicePaymentState } from '@/lib/invoicing';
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

import { z } from 'zod';

import { payTokenSchema } from '@/lib/validation/audit-payment';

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

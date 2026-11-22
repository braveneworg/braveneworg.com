import type { GlobalConfig } from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import { DOCUMENT_NUMBERS } from '@/lib/fields/invoicing';
import { FIRST_NUMBER } from '@/lib/invoicing';

/**
 * The next invoice number and the next estimate number (CONTEXT.md, "Invoice
 * number"). A stored counter, never worked out from the documents that
 * exist: a number is never used again, so deleting a draft must leave a gap.
 * Nobody sets it by hand. The number field of each collection reads it and
 * moves it on, past the access rules, when a new document is saved
 * (`src/lib/fields/invoicing.ts`). Not seeded.
 */
export const DocumentNumbers: GlobalConfig = {
  slug: DOCUMENT_NUMBERS,
  label: 'Document numbers',
  access: { read: authenticated, update: () => false },
  admin: { hidden: true },
  fields: [
    { name: 'nextInvoice', type: 'number', required: true, defaultValue: FIRST_NUMBER },
    { name: 'nextEstimate', type: 'number', required: true, defaultValue: FIRST_NUMBER },
  ],
};

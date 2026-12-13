/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { CollectionConfig } from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import { DOCUMENT_KINDS, DOCUMENT_NUMBERS } from '@/lib/fields/invoicing';

const never = (): boolean => false;

/**
 * The two runs of numbers: invoices and estimates, one document a run, each
 * holding how many numbers the run has given (GLOSSARY.md, "Invoice number").
 * A stored count, never worked out from the documents that exist: a number
 * is never used again, so deleting a draft must leave a gap.
 *
 * Nobody writes it by hand, and nothing writes it through the Local API
 * either. The number field of each collection moves a run on and reads its
 * count back in one step of the database (`takeNumber` in
 * `src/lib/fields/invoicing.ts`), so two drafts saved in the same moment are
 * never given one number. The unique index on `run` keeps two saves, racing
 * to start a run, from starting two. Not seeded: a run starts with its first
 * number.
 */
export const DocumentNumbers: CollectionConfig = {
  slug: DOCUMENT_NUMBERS,
  labels: { singular: 'Number run', plural: 'Number runs' },
  access: { read: authenticated, create: never, update: never, delete: never },
  admin: { hidden: true, useAsTitle: 'run' },
  fields: [
    { name: 'run', type: 'select', required: true, unique: true, index: true, options: [...DOCUMENT_KINDS] },
    { name: 'count', type: 'number', required: true, defaultValue: 0 },
  ],
};

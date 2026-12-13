/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { CollectionConfig } from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import { authenticatedDrafts } from '@/lib/access/authenticatedDrafts';
import {
  actionsField,
  clientFields,
  dateSentField,
  fromField,
  lineItemsField,
  numberField,
  standingField,
  statusField,
  tokenField,
  totalField,
} from '@/lib/fields/invoicing';
import { ESTIMATE_STATUSES } from '@/lib/invoicing';
import { estimatePath } from '@/lib/routes';

/** The page the client reads: what the Preview button opens. A draft's page answers only to a signed-in admin. */
const preview = ({ token }: Record<string, unknown>): string | null =>
  typeof token === 'string' && token ? `${process.env.NEXT_PUBLIC_SERVER_URL ?? ''}${estimatePath(token)}` : null;

/**
 * What the owner expects a job to cost, sent before the work is agreed (an
 * Estimate in GLOSSARY.md). Never payable: it has no date due, takes no promo
 * code and records no payment, and the site records no acceptance. Closed
 * and fixed once sent exactly as an invoice is (`Invoices.ts`).
 */
export const Estimates: CollectionConfig = {
  slug: 'estimates',
  labels: { singular: 'Estimate', plural: 'Estimates' },
  admin: {
    useAsTitle: 'number',
    defaultColumns: ['number', 'clientName', 'total', 'standing', 'dateSent'],
    description:
      'What you expect a job to cost, sent before the work is agreed. Nothing is owed on an estimate. Once the client says yes, make one or more invoices from it: a deposit, then the balance.',
    preview,
  },
  defaultSort: '-createdAt',
  disableDuplicate: true,
  access: {
    read: authenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticatedDrafts,
  },
  fields: [
    actionsField(),
    numberField('estimate'),
    tokenField(),
    ...clientFields(),
    lineItemsField(),
    statusField(ESTIMATE_STATUSES),
    standingField(),
    totalField(),
    dateSentField(),
    fromField(),
  ],
};

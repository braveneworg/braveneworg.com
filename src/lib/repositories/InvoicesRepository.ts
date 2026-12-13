/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import type { RequiredDataFromCollectionSlug } from 'payload';

import type { Invoice } from '@/payload-types';

import { closedStore } from './closed-store';

export type NewInvoice = RequiredDataFromCollectionSlug<'invoices'>;

/** What a service may write on a stored invoice: any of its fields, the ones the admin cannot touch included. */
export type InvoiceChange = Partial<NewInvoice>;

/** The estimate an invoice was made from comes with it, for its number. */
const store = closedStore('invoices', { depth: 1 });

/**
 * A closed store: never cached, and every call made past the access rules.
 * An invoice is read by the client it bills (through its token), by the
 * owner's actions and by the webhook, and each must see the latest status.
 * Past the access rules is the only way a sent invoice is written: the
 * collection's field access closes it to the admin and the API, so what may
 * change, and when, is the services' to state (`InvoicingService`,
 * `InvoicePaymentService`).
 */
export const InvoicesRepository = {
  create: (data: NewInvoice): Promise<Invoice> => store.create(data),
  findByToken: (token: string): Promise<Invoice | null> => store.findOne({ token: { equals: token } }),
  findById: (id: string): Promise<Invoice | null> => store.findById(id),
  update: (id: string, data: InvoiceChange): Promise<Invoice> => store.update(id, data),
};

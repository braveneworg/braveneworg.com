/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { EstimateStatus, InvoiceStatus } from '@/lib/invoicing';

/**
 * The lifecycle of an invoice and of an estimate: which of the owner's
 * actions each status opens. Stated once, here. `InvoicingService` refuses
 * from it and the admin's panel (`DocumentActions`) draws its buttons from
 * it, so what the owner is offered and what the server will do cannot drift
 * apart. Pure, since a client component and the server both import it. The
 * words are the glossary's (`GLOSSARY.md`, "Invoicing").
 */

/** The two kinds of document the owner sends a client. */
export type LifecycleKind = 'invoice' | 'estimate';

/** Everything the owner can do to a stored document from the admin. */
export const OWNER_ACTIONS = [
  'send',
  'send-again',
  'record-payment',
  'invoice-from-estimate',
  'cancel',
  'duplicate',
] as const;

export type OwnerAction = (typeof OWNER_ACTIONS)[number];

type Opens<Status extends string> = Readonly<Record<Status, readonly OwnerAction[]>>;

/** A draft is sent; a sent invoice is sent again, paid or cancelled; a paid one is closed; a cancelled one is copied. */
const INVOICE: Opens<InvoiceStatus> = {
  draft: ['send'],
  sent: ['send-again', 'record-payment', 'cancel'],
  paid: [],
  cancelled: ['duplicate'],
};

/** An estimate is never payable: where an invoice takes a payment, a sent estimate gives an invoice. */
const ESTIMATE: Opens<EstimateStatus> = {
  draft: ['send'],
  sent: ['send-again', 'invoice-from-estimate', 'cancel'],
  cancelled: ['duplicate'],
};

/** Read by key through a Map, so a status is only ever one of a lifecycle's own words. */
const LIFECYCLES: ReadonlyMap<LifecycleKind, ReadonlyMap<string, readonly OwnerAction[]>> = new Map([
  ['invoice', new Map(Object.entries(INVOICE))],
  ['estimate', new Map(Object.entries(ESTIMATE))],
]);

const NOTHING: readonly OwnerAction[] = [];

/**
 * The owner's actions a document of this kind and status is open to, in the
 * order the admin offers them. A document with no status yet is a draft, as
 * `statusName` reads it; a status that is no word of this kind opens
 * nothing.
 */
export const actionsOpenTo = (kind: LifecycleKind, status: string | null | undefined): readonly OwnerAction[] =>
  LIFECYCLES.get(kind)?.get(status || 'draft') ?? NOTHING;

/** Whether a document of this kind and status is open to one action. */
export const allows = (kind: LifecycleKind, status: string | null | undefined, action: OwnerAction): boolean =>
  actionsOpenTo(kind, status).includes(action);

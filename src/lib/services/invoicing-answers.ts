/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { LifecycleKind, OwnerAction } from '@/lib/document-lifecycle';
import { logger } from '@/lib/logger';
import type { BillingDocument } from '@/lib/services/invoicing-kinds';

/**
 * What the owner is told after one of their actions on an invoice or an
 * estimate: what was done, or why nothing was. Every sentence
 * `InvoicingService` answers with that is not a kind's own is here, and
 * the one way a failed email becomes a sentence.
 */

/** A new draft the owner will want to open next. */
interface OpenNext {
  collection: 'invoices' | 'estimates';
  id: string;
}

export type InvoicingResult = { ok: true; message: string; open?: OpenNext } | { ok: false; message: string };

export const done = (message: string, open?: OpenNext): InvoicingResult => ({
  ok: true,
  message,
  ...(open ? { open } : {}),
});

export const refused = (message: string): InvoicingResult => ({ ok: false, message });

export const NO_NAME = 'Add your name in Site settings first: a document names you as the person to contact.';
const NOT_A_DRAFT = (number: string): string => `Only a draft is sent. ${number} is no longer one.`;
export const NOTHING_OWED = (number: string): string => `Give the line items a cost first: ${number} comes to nothing.`;
export const SENT_NOT_DELIVERED = (number: string, to: string): string =>
  `${number} is sent and its page is live, but the email to ${to} failed. Press Send again to deliver it.`;
export const NOT_DELIVERED = (number: string, to: string): string =>
  `The email to ${to} failed. ${number} is unchanged: try again.`;
export const COLLECTED = (number: string): string =>
  `Stripe has collected ${number}, or is settling it. Reload in a moment: it will show as paid.`;

export const numberOf = ({ number }: { number?: string | null }): string => number ?? '';

const whyNotSent = (kind: LifecycleKind, document: BillingDocument | null): string =>
  document ? NOT_A_DRAFT(numberOf(document)) : `That ${kind} no longer exists.`;

const whyNotCancelled = (kind: LifecycleKind, document: BillingDocument | null): string =>
  document?.status === 'paid'
    ? 'A paid invoice cannot be cancelled.'
    : `Only a sent ${kind} is cancelled. A draft is deleted.`;

/** Why a document is not open to an action, in words for the owner. One that no longer exists is open to none. */
export const whyNot = (action: OwnerAction, kind: LifecycleKind, document: BillingDocument | null): string => {
  switch (action) {
    case 'send':
      return whyNotSent(kind, document);
    case 'send-again':
      return kind === 'invoice' ? 'Only a sent, unpaid invoice is sent again.' : 'Only a sent estimate is sent again.';
    case 'cancel':
      return whyNotCancelled(kind, document);
    case 'duplicate':
      return `Only a cancelled ${kind} is duplicated.`;
    case 'record-payment':
      return 'A payment is recorded on a sent, unpaid invoice only.';
    case 'invoice-from-estimate':
      return 'An invoice is made from a sent estimate only.';
  }
};

/** A send that failed, as a word for the owner instead of a throw. */
export const delivered = async (number: string, send: Promise<void>): Promise<boolean> => {
  try {
    await send;

    return true;
  } catch (error) {
    logger.error('A document was sent, but its email failed', { err: error, number });

    return false;
  }
};

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import {
  dateDueAfter,
  type EstimateStatus,
  invoiceAmountOwed,
  type InvoiceStatus,
  isOverdue,
  type PaymentMethod,
  totalOf,
} from '@/lib/invoicing';
import { type StoredPromo, storedPromo } from '@/lib/promo-code';
import type { Estimate, Invoice, SiteSetting } from '@/payload-types';

/**
 * What a client is shown of an invoice or an estimate, and what sending one
 * stamps on it. The page and the email are both drawn from a view, and a
 * view is the only way a stored document reaches either: it carries no time
 * spent, no token, no id and no address. Types and pure functions only.
 */

/** Who a document is from: the business, and the owner as the person to contact. */
export interface Sender {
  businessName: string;
  ownerName: string;
  phone: string;
  email: string;
}

/** Who a document sent now is from, as Site settings read. The owner's name is empty until it is filled in there. */
export const senderFrom = ({
  businessName,
  ownerName,
  phone,
  email,
}: Pick<SiteSetting, 'businessName' | 'ownerName' | 'phone' | 'email'>): Sender => ({
  businessName,
  ownerName: ownerName ?? '',
  phone,
  email,
});

/** One line item as a client reads it: what was done and what it costs. */
export interface DocumentLine {
  /** Tells the line from its neighbours when it is drawn: its place in the list, since two lines may read alike. */
  key: string;
  description: string;
  amount: number;
}

interface DocumentView {
  number: string;
  from: Sender;
  clientName: string;
  lineItems: DocumentLine[];
  /** US dollars, before any promo code. */
  total: number;
  /** ISO 8601. */
  dateSent?: string;
}

export interface EstimateView extends DocumentView {
  status: EstimateStatus;
}

export interface InvoiceView extends DocumentView {
  status: InvoiceStatus;
  /** Sent, and its date due has passed unpaid. */
  overdue: boolean;
  /** ISO 8601. */
  dateDue?: string;
  /** The promo code the invoice took. */
  promo?: StoredPromo;
  /** US dollars: the total, less the percent of the code the invoice took. */
  amountOwed: number;
  /** How a paid invoice was paid. */
  payment?: { method: PaymentMethod; paidAt: string; amount: number };
  /** The estimate the invoice was made from. */
  estimateNumber?: string;
}

interface SendingOptions {
  /** ISO 8601: the moment of sending. */
  now: string;
  /** Site settings as they read now. */
  sender: Sender;
}

/** What sending stamps on an estimate: when, and who it is from. */
export interface EstimateSending {
  dateSent: string;
  from: Sender;
}

/** What sending stamps on an invoice: the same, the day it is due, and the promo code it takes. */
export interface InvoiceSending extends EstimateSending {
  dateDue: string;
  promo?: StoredPromo;
}

export const estimateSending = ({ now, sender }: SendingOptions): EstimateSending => ({ dateSent: now, from: sender });

/**
 * What sending an invoice at `now` stamps on it. Sending writes exactly
 * this, and the preview of a draft is drawn from the same stamp, so the
 * preview is the document the client will get. `promo` is the code the owner
 * placed, at the percent it is worth at that moment: the Redemption.
 */
export const invoiceSending = (
  { dateDue }: Pick<Invoice, 'dateDue'>,
  { now, sender, promo }: SendingOptions & { promo?: StoredPromo }
): InvoiceSending => ({
  ...estimateSending({ now, sender }),
  dateDue: dateDue ?? dateDueAfter(now),
  ...(promo ? { promo } : {}),
});

type StoredDocument = Pick<Estimate, 'number' | 'from' | 'clientName' | 'lineItems' | 'dateSent'>;

/** Who a stored document is from. A draft has no one stamped on it yet. */
const senderOf = (from: StoredDocument['from']): Sender => ({
  businessName: from?.businessName ?? '',
  ownerName: from?.ownerName ?? '',
  phone: from?.phone ?? '',
  email: from?.email ?? '',
});

const documentView = ({ number, from, clientName, lineItems, dateSent }: StoredDocument): DocumentView => ({
  number: number ?? '',
  from: senderOf(from),
  clientName,
  lineItems: lineItems.map(({ description, amount }, index) => ({ key: `line-${index + 1}`, description, amount })),
  total: totalOf(lineItems),
  ...(dateSent ? { dateSent } : {}),
});

export const estimateView = (estimate: Estimate): EstimateView => ({
  ...documentView(estimate),
  status: estimate.status,
});

const paymentOf = ({ status, payment }: Invoice): InvoiceView['payment'] =>
  status === 'paid' && payment?.method && payment.paidAt
    ? { method: payment.method, paidAt: payment.paidAt, amount: payment.amount ?? 0 }
    : undefined;

/** The estimate an invoice was made from, when the read populated it. */
const estimateNumberOf = ({ estimate }: Invoice): string | undefined =>
  typeof estimate === 'object' && estimate?.number ? estimate.number : undefined;

export const invoiceView = (invoice: Invoice, now: Date | string): InvoiceView => {
  const promo = storedPromo(invoice);
  const payment = paymentOf(invoice);
  const estimateNumber = estimateNumberOf(invoice);

  return {
    ...documentView(invoice),
    status: invoice.status,
    overdue: isOverdue(invoice, now),
    amountOwed: invoiceAmountOwed(invoice),
    ...(invoice.dateDue ? { dateDue: invoice.dateDue } : {}),
    ...(promo ? { promo } : {}),
    ...(payment ? { payment } : {}),
    ...(estimateNumber ? { estimateNumber } : {}),
  };
};

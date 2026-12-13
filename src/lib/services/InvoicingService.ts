/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { allows, type LifecycleKind } from '@/lib/document-lifecycle';
import { senderFrom } from '@/lib/invoice-view';
import { totalOf } from '@/lib/invoicing';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import {
  COLLECTED,
  delivered,
  done,
  type InvoicingResult,
  NO_NAME,
  NOT_DELIVERED,
  NOTHING_OWED,
  numberOf,
  refused,
  SENT_NOT_DELIVERED,
  whyNot,
} from '@/lib/services/invoicing-answers';
import { type BillingDocument, type DocumentKind, ESTIMATES, INVOICES } from '@/lib/services/invoicing-kinds';
import { invoiceFromEstimate, recordPayment } from '@/lib/services/invoicing-one-kind';
import type { InvoicingAction } from '@/lib/validation/invoicing';

/**
 * What the owner does to an invoice or an estimate from the admin: send it,
 * send it again, cancel it, duplicate it, record a payment, make an invoice
 * from an estimate. The collections' field access closes a sent document to
 * the admin and the API, so these are the only writes it ever gets. Whether
 * a document is open to an action is the lifecycle's to say
 * (`src/lib/document-lifecycle.ts`); what each action does is stated here,
 * once for both kinds. What differs between the kinds is in
 * `invoicing-kinds.ts`, and the two actions only one kind takes in
 * `invoicing-one-kind.ts`. The words are the glossary's (`GLOSSARY.md`,
 * "Invoicing").
 *
 * `perform` answers the owner in words: what was done, or why nothing was.
 * The caller has already checked that an admin is asking, and hands in the
 * moment it is.
 */

export type { InvoicingResult } from '@/lib/services/invoicing-answers';

/**
 * Sends a draft. The stamp is written first, so a client is never emailed a
 * link to a page that does not exist. If the email then fails the document
 * is sent all the same and the owner is told to send it again.
 */
const send = async <Document extends BillingDocument>(
  kind: DocumentKind<Document>,
  draft: Document,
  now: string
): Promise<InvoicingResult> => {
  const sender = senderFrom(await GlobalsRepository.siteSettings());

  if (totalOf(draft.lineItems) <= 0) {
    return refused(NOTHING_OWED(numberOf(draft)));
  }

  if (!sender.ownerName) {
    return refused(NO_NAME);
  }

  const outcome = await kind.markSent(draft, { now, sender });

  if ('refused' in outcome) {
    return refused(outcome.refused);
  }

  const { sent } = outcome;
  const number = numberOf(sent);

  return (await delivered(number, kind.email(sent, now)))
    ? done(`${number} was sent to ${sent.clientEmail}.`)
    : refused(SENT_NOT_DELIVERED(number, sent.clientEmail));
};

/**
 * Sends a sent document again, unchanged, to the same address or a corrected
 * one. The address is the one thing about a sent document the owner may
 * correct, and the date sent never moves.
 */
const sendAgain = async <Document extends BillingDocument>(
  kind: DocumentKind<Document>,
  document: Document,
  correctedEmail: string | undefined,
  now: string
): Promise<InvoicingResult> => {
  const current =
    correctedEmail && correctedEmail !== document.clientEmail
      ? await kind.change(document.id, { clientEmail: correctedEmail })
      : document;
  const number = numberOf(current);

  return (await delivered(number, kind.email(current, now)))
    ? done(`${number} was sent again to ${current.clientEmail}.`)
    : refused(NOT_DELIVERED(number, current.clientEmail));
};

/**
 * Cancels a sent document: its page stays and says so, and its number is
 * never used again. Whatever could still take money is shut first, and a
 * document Stripe is collecting is treated as paid.
 */
const cancel = async <Document extends BillingDocument>(
  kind: DocumentKind<Document>,
  document: Document
): Promise<InvoicingResult> => {
  const number = numberOf(document);

  if ((await kind.closePayment(document)) === 'collected') {
    return refused(COLLECTED(number));
  }

  await kind.change(document.id, { status: 'cancelled' });

  return done(kind.cancelledWords(number));
};

/** A cancelled document as a new draft under a new number. How a sent document is corrected. */
const duplicate = async <Document extends BillingDocument>(
  kind: DocumentKind<Document>,
  document: Document
): Promise<InvoicingResult> => {
  const draft = await kind.copy(document);

  return done(`${numberOf(draft)} is a new draft with the lines of ${numberOf(document)}.`, {
    collection: kind.collection,
    id: draft.id,
  });
};

/** Reads the document and asks the lifecycle before anything is done to it. */
const whenOpen = async <Document extends BillingDocument>(
  kind: DocumentKind<Document>,
  { id, action }: Pick<InvoicingAction, 'id' | 'action'>,
  act: (document: Document) => Promise<InvoicingResult>
): Promise<InvoicingResult> => {
  const document = await kind.find(id);

  return document && allows(kind.name, document.status, action)
    ? act(document)
    : refused(whyNot(action, kind.name, document));
};

/** The actions an invoice and an estimate both take. */
type SharedAction = Extract<InvoicingAction, { kind: LifecycleKind }>;

const shared = <Document extends BillingDocument>(
  kind: DocumentKind<Document>,
  input: SharedAction,
  now: string
): Promise<InvoicingResult> =>
  whenOpen(kind, input, (document) => {
    switch (input.action) {
      case 'send':
        return send(kind, document, now);
      case 'send-again':
        return sendAgain(kind, document, input.email, now);
      case 'cancel':
        return cancel(kind, document);
      case 'duplicate':
        return duplicate(kind, document);
    }
  });

/** Does one of the owner's actions, as parsed by `invoicingActionSchema`, at the moment `now`. */
const perform = (input: InvoicingAction, now: Date): Promise<InvoicingResult> => {
  switch (input.action) {
    case 'record-payment':
      return whenOpen(INVOICES, input, (invoice) => recordPayment(invoice, input, now));
    case 'invoice-from-estimate':
      return whenOpen(ESTIMATES, input, invoiceFromEstimate);
    default:
      return input.kind === 'invoice'
        ? shared(INVOICES, input, now.toISOString())
        : shared(ESTIMATES, input, now.toISOString());
  }
};

export const InvoicingService = { perform };

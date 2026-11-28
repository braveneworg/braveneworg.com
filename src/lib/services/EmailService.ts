/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { createElement, type ReactNode } from 'react';

import { Resend } from 'resend';

import { AuditPaidEmail } from '@/emails/audit-paid';
import { AuditPaidOwnerEmail } from '@/emails/audit-paid-owner';
import { ContactOwnerEmail } from '@/emails/contact-owner';
import { EstimateEmail } from '@/emails/estimate';
import { InvoiceEmail } from '@/emails/invoice';
import { InvoicePaidOwnerEmail, type PaymentConflict } from '@/emails/invoice-paid-owner';
import { InvoiceReceiptEmail } from '@/emails/invoice-receipt';
import { PromoCodeEmail } from '@/emails/promo-code';
import { PromoCodeRequestedEmail } from '@/emails/promo-code-requested';
import { QuoteOwnerEmail } from '@/emails/quote-owner';
import { WaitlistOwnerEmail } from '@/emails/waitlist-owner';
import { fullName } from '@/lib/full-name';
import type { EstimateView, InvoiceView } from '@/lib/invoice-view';
import { storedPromo } from '@/lib/promo-code';
import type { OfferedCode } from '@/lib/services/PromoCodeService';
import type { AuditEmailRequest } from '@/lib/validation/audit-request';
import type { ContactMessage } from '@/lib/validation/contact-message';
import type { QuoteEmailRequest } from '@/lib/validation/quote-request';

const required = (value: string | undefined, name: string): string => {
  if (!value) {
    throw new Error(`${name} is not set`);
  }

  return value;
};

interface Message {
  to: string;
  subject: string;
  react: ReactNode;
  replyTo?: string;
}

const send = async (message: Message): Promise<void> => {
  const resend = new Resend(required(process.env.RESEND_API_KEY, 'RESEND_API_KEY'));
  const { error } = await resend.emails.send({ from: required(process.env.EMAIL_FROM, 'EMAIL_FROM'), ...message });

  if (error) {
    throw new Error(`Resend: ${error.message}`);
  }
};

const ownerAddress = (): string => required(process.env.AUDIT_NOTIFY_EMAIL, 'AUDIT_NOTIFY_EMAIL');

/**
 * Delivers a contact message to the owner's contact address; replying goes to
 * the requester. There is no stored copy, so a failure here is the message lost.
 */
const sendContactMessage = async (message: ContactMessage): Promise<void> =>
  send({
    to: required(process.env.CONTACT_NOTIFY_EMAIL, 'CONTACT_NOTIFY_EMAIL'),
    replyTo: message.email,
    subject: `New contact message from ${message.name}`,
    react: createElement(ContactOwnerEmail, message),
  });

interface QuoteRequestOptions {
  /** The public email from Site settings, where quote requests are delivered. */
  to: string;
}

/**
 * Tells the owner what a visitor asked for; replying goes to them. The
 * address is the caller's to give: quote requests go to the public email in
 * Site settings, and no variable names it. The request is stored before
 * this is sent, and the requester is sent nothing.
 */
const sendQuoteRequest = async (
  { firstName, lastName, email, phone, website, message }: QuoteEmailRequest,
  { to }: QuoteRequestOptions
): Promise<void> =>
  send({
    to,
    replyTo: email,
    subject: `New quote request from ${fullName({ firstName, lastName })}`,
    react: createElement(QuoteOwnerEmail, { firstName, lastName, email, phone, website, message }),
  });

interface PaidOptions {
  amount: number;
  /** ISO 8601, from the webhook event. */
  paidAt: string;
}

/** From the webhook: the payment went through and the two-day promise stands. */
const sendRequesterPaidConfirmation = async (request: AuditEmailRequest, { amount }: PaidOptions): Promise<void> =>
  send({
    to: request.email,
    subject: 'Your website audit is confirmed',
    react: createElement(AuditPaidEmail, { ...request, amount }),
  });

/** A paid request as the owner's email reads it: the fields it shows, and the promo group it was stored with. */
type PaidEmailRequest = AuditEmailRequest & Parameters<typeof storedPromo>[0];

/**
 * From the webhook: the owner now owes a video. The one email the owner gets
 * about an audit, since an unpaid request sends none, so it carries what the
 * requester wrote and the promo code the request was stored with.
 */
const sendOwnerPaidNotification = async (request: PaidEmailRequest, { amount, paidAt }: PaidOptions): Promise<void> =>
  send({
    to: ownerAddress(),
    replyTo: request.email,
    subject: `Paid: record the video for ${request.businessName}`,
    react: createElement(AuditPaidOwnerEmail, { ...request, amount, paidAt, promo: storedPromo(request) }),
  });

/** To a visitor who asked for a code: the offered code, large and labelled. Only after the lead gate verified them. */
const sendPromoCode = async (email: string, offered: OfferedCode): Promise<void> =>
  send({
    to: email,
    subject: 'Your promo code for a website audit',
    react: createElement(PromoCodeEmail, offered),
  });

/** To the owner's promo address: who asked and what they got, for follow-up if the code goes unused. The one record. */
const sendPromoCodeRequested = async (email: string, offered: OfferedCode): Promise<void> =>
  send({
    to: required(process.env.PROMO_NOTIFY_EMAIL, 'PROMO_NOTIFY_EMAIL'),
    replyTo: email,
    subject: `Promo code requested by ${email}`,
    react: createElement(PromoCodeRequestedEmail, { email, ...offered }),
  });

/** As much of a stored waitlist entry as the owner's email shows. */
interface WaitlistEmailEntry {
  email: string;
  phone?: string | null;
}

interface WaitlistEntryOptions {
  /** True when the address was already waiting and its entry was updated. */
  repeat: boolean;
}

/**
 * Tells the owner someone joined the waitlist; replying goes to them. It
 * goes to the audit form's notification address: the waitlist is the audit
 * form's other state, and the owner has no new address to set. The visitor
 * is sent nothing.
 */
const sendWaitlistEntry = async (
  { email, phone }: WaitlistEmailEntry,
  { repeat }: WaitlistEntryOptions
): Promise<void> =>
  send({
    to: ownerAddress(),
    replyTo: email,
    subject: `Waitlist: ${email} wants an audit`,
    react: createElement(WaitlistOwnerEmail, { email, phone, repeat }),
  });

interface DocumentDelivery {
  /** The client's address, as typed on the document. */
  to: string;
  /** The document's page, by its token. */
  url: string;
}

/**
 * Sends an invoice to its client: when the owner sends it, and again
 * unchanged when they send it again. A reply goes to the public email the
 * invoice is from.
 */
const sendInvoice = async (invoice: InvoiceView, { to, url }: DocumentDelivery): Promise<void> =>
  send({
    to,
    replyTo: invoice.from.email,
    subject: `Invoice ${invoice.number} from ${invoice.from.businessName}`,
    react: createElement(InvoiceEmail, { invoice, url }),
  });

/** Sends an estimate to its client, as an invoice is sent. */
const sendEstimate = async (estimate: EstimateView, { to, url }: DocumentDelivery): Promise<void> =>
  send({
    to,
    replyTo: estimate.from.email,
    subject: `Estimate ${estimate.number} from ${estimate.from.businessName}`,
    react: createElement(EstimateEmail, { estimate, url }),
  });

/** The Receipt: to the client, when their invoice becomes paid, by Stripe or by a payment the owner recorded. */
const sendInvoiceReceipt = async (invoice: InvoiceView, { to, url }: DocumentDelivery): Promise<void> =>
  send({
    to,
    replyTo: invoice.from.email,
    subject: `Receipt for invoice ${invoice.number}`,
    react: createElement(InvoiceReceiptEmail, { invoice, url }),
  });

interface InvoicePaidNotice {
  /** The public email from Site settings, where word of a Stripe payment goes. */
  to: string;
  /** The client's address. */
  replyTo: string;
  /** What Stripe collected, in US dollars. */
  amount: number;
  /** ISO 8601, from the webhook event. */
  paidAt: string;
  /** Set when the invoice was already paid or cancelled, and so was left as it was. */
  conflict?: PaymentConflict;
}

/**
 * Tells the owner Stripe collected an invoice. The address is the caller's
 * to give, as for a quote request. A payment the owner recorded sends them
 * nothing. With a conflict, the same email warns that the money arrived for
 * an invoice that was no longer payable.
 */
const sendInvoicePaidNotice = async (
  invoice: InvoiceView,
  { to, replyTo, amount, paidAt, conflict }: InvoicePaidNotice
): Promise<void> =>
  send({
    to,
    replyTo,
    subject: conflict
      ? `Check invoice ${invoice.number}: Stripe collected a payment`
      : `Paid: invoice ${invoice.number}`,
    react: createElement(InvoicePaidOwnerEmail, { invoice, amount, paidAt, conflict }),
  });

export const EmailService = {
  sendInvoice,
  sendEstimate,
  sendInvoiceReceipt,
  sendInvoicePaidNotice,
  sendRequesterPaidConfirmation,
  sendOwnerPaidNotification,
  sendContactMessage,
  sendQuoteRequest,
  sendPromoCode,
  sendPromoCodeRequested,
  sendWaitlistEntry,
};

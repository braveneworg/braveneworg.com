import 'server-only';

import { createElement, type ReactNode } from 'react';

import { Resend } from 'resend';

import { AuditConfirmationEmail } from '@/emails/audit-confirmation';
import { AuditOwnerEmail } from '@/emails/audit-owner';
import { AuditPaidEmail } from '@/emails/audit-paid';
import { AuditPaidOwnerEmail } from '@/emails/audit-paid-owner';
import { ContactOwnerEmail } from '@/emails/contact-owner';
import type { AuditEmailRequest } from '@/lib/validation/audit-request';
import type { ContactMessage } from '@/lib/validation/contact-message';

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

/** The promo code a request was stored with, as the emails name it. */
export interface NamedPromo {
  code: string;
  percent: number;
}

interface OwnerNotificationOptions {
  /** Whether Turnstile verified the request; the subject and body say so when not. */
  captchaVerified: boolean;
  /** The price the request was stored with, in US dollars, discount included. */
  amount: number;
  promo?: NamedPromo;
}

/** Tells the owner about a new, unpaid audit request; replying goes to the requester. */
const sendOwnerNotification = async (
  request: AuditEmailRequest,
  { captchaVerified, amount, promo }: OwnerNotificationOptions
): Promise<void> =>
  send({
    to: ownerAddress(),
    replyTo: request.email,
    subject: `New audit request${captchaVerified ? '' : ' (captcha not verified)'}: ${request.businessName}`,
    react: createElement(AuditOwnerEmail, { ...request, captchaVerified, amount, promo }),
  });

interface RequesterConfirmationOptions {
  /** The request's pay page. */
  payUrl: string;
  /** The price the request was stored with, in US dollars, discount included. */
  amount: number;
  promo?: NamedPromo;
}

/**
 * Confirms the request to the person who sent it, with the link to pay. Only
 * for verified requests: the address is whatever the form was given.
 */
const sendRequesterConfirmation = async (
  request: AuditEmailRequest,
  { payUrl, amount, promo }: RequesterConfirmationOptions
): Promise<void> =>
  send({
    to: request.email,
    subject: 'Your website audit request',
    react: createElement(AuditConfirmationEmail, { ...request, payUrl, amount, promo }),
  });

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

/** From the webhook: the owner now owes a video. */
const sendOwnerPaidNotification = async (request: AuditEmailRequest, { amount, paidAt }: PaidOptions): Promise<void> =>
  send({
    to: ownerAddress(),
    replyTo: request.email,
    subject: `Paid: record the video for ${request.businessName}`,
    react: createElement(AuditPaidOwnerEmail, { ...request, amount, paidAt }),
  });

export const EmailService = {
  sendOwnerNotification,
  sendRequesterConfirmation,
  sendRequesterPaidConfirmation,
  sendOwnerPaidNotification,
  sendContactMessage,
};

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { isAuditHref } from '@/lib/audit-cta';
import { googleTag } from '@/lib/google-analytics';
import { isPageHref, QUOTE_PATH } from '@/lib/routes';

/**
 * The site's key events: the ten things a visitor does that the owner counts
 * as a conversion, by the name each is sent to Google Analytics under.
 *
 * Sending one does not make it a key event. The owner marks each name as a
 * key event in the Analytics console by hand, so a name changed here is one
 * to change there, and a name added here is one to add there. Ten is the
 * owner's limit (2026-11-25): an eleventh takes the place of one of these.
 *
 * Four are a press on a link, wherever the link is (`keyEventForLink`). Five
 * are a lead form that was sent and accepted, never a press on its button:
 * a press the form refused is no conversion (`LeadForm`'s `keyEvent`). One
 * is the audit fee, paid (`AuditCheckout`).
 *
 * The names follow Google's rules (a letter first, then letters, numbers
 * and underscores, 40 characters at most) and take none of the names it
 * keeps for itself, `click` and `form_submit` among them
 * (https://support.google.com/analytics/answer/13316687). The payment is
 * not Google's `purchase`: that event must carry a transaction ID, and the
 * browser holds none it may hand to a third party.
 */
export const KEY_EVENTS = {
  /** A press on a `tel:` link. */
  phoneCall: 'phone_call_click',
  /** A press on a `mailto:` link. */
  email: 'email_click',
  /** A press on a link to the audit page. */
  auditCta: 'audit_cta_click',
  /** A press on a link to the quote page. */
  quoteCta: 'quote_cta_click',
  /** An audit request, stored. */
  auditRequest: 'audit_request_submit',
  /** The audit fee, paid on this page and confirmed by the server. Sent with its `value` and `currency`. */
  auditPayment: 'audit_payment',
  /** A quote request, stored. */
  quoteRequest: 'quote_request_submit',
  /** A message from the contact form, sent. */
  contactMessage: 'contact_form_submit',
  /** A waitlist entry, stored. */
  waitlist: 'waitlist_signup',
  /** A promo code, asked for and emailed. */
  promoCodeRequest: 'promo_code_request',
} as const;

export type KeyEvent = (typeof KEY_EVENTS)[keyof typeof KEY_EVENTS];

/** What a key event is worth: the amount, and the currency the amount is in. */
export interface KeyEventValue {
  /** US dollars. */
  value: number;
  currency: 'USD';
}

/**
 * The key event a press on a link is, if it is one: a phone number, an email
 * address, the audit page or the quote page. Read against the address of
 * the page the link is on, as the browser reads it, so the link may be
 * relative or full, and may carry a query or a hash.
 */
export const keyEventForLink = (href: string, pageUrl: string): KeyEvent | undefined => {
  if (!URL.canParse(href, pageUrl)) {
    return undefined;
  }

  const { protocol } = new URL(href, pageUrl);

  if (protocol === 'tel:') {
    return KEY_EVENTS.phoneCall;
  }

  if (protocol === 'mailto:') {
    return KEY_EVENTS.email;
  }

  if (isAuditHref(href, pageUrl)) {
    return KEY_EVENTS.auditCta;
  }

  return isPageHref(href, pageUrl, QUOTE_PATH) ? KEY_EVENTS.quoteCta : undefined;
};

/**
 * Sends a key event to Google Analytics, for a visitor who allowed it. The
 * Google tag is on the page only then, so on any other page this does
 * nothing: no request, and nothing kept to send later. Nothing a visitor
 * typed goes with an event: its name, and for the payment its amount, are
 * all that is sent, beside what the tag adds to every event (the page).
 */
export const sendKeyEvent = (name: KeyEvent, value?: KeyEventValue): void => {
  googleTag()?.('event', name, { ...value });
};

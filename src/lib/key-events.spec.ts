/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { KEY_EVENTS, keyEventForLink, sendKeyEvent } from './key-events';

const PAGE = 'https://www.braveneworg.com/services';

/** Names Google Analytics collects by itself or keeps for itself on a web stream; a custom event never takes one. */
const RESERVED = [
  'ad_impression',
  'app_remove',
  'app_store_refund',
  'app_store_subscription_cancel',
  'app_store_subscription_renew',
  'click',
  'error',
  'file_download',
  'first_open',
  'first_visit',
  'form_start',
  'form_submit',
  'in_app_purchase',
  'page_view',
  'scroll',
  'session_start',
  'user_engagement',
  'view_complete',
  'video_progress',
  'video_start',
  'view_search_results',
];

describe('KEY_EVENTS', () => {
  // The owner marks each name as a key event in the Analytics console by
  // hand: a name changed here is one to change there, and the limit of ten
  // is the owner's (2026-11-25).
  it('names the ten events the owner marks as key events, and no more', () => {
    expect(Object.values(KEY_EVENTS)).toEqual([
      'phone_call_click',
      'email_click',
      'audit_cta_click',
      'quote_cta_click',
      'audit_request_submit',
      'audit_payment',
      'quote_request_submit',
      'contact_form_submit',
      'waitlist_signup',
      'promo_code_request',
    ]);
  });

  // Google's rules: a letter first, then letters, numbers and underscores, 40 characters at most.
  it.each(Object.values(KEY_EVENTS))('%s is a name Google Analytics accepts', (name) => {
    expect(name).toMatch(/^[a-z][a-z0-9_]{0,39}$/);
  });

  it('takes no name Google Analytics keeps for itself', () => {
    expect(Object.values(KEY_EVENTS).filter((name) => RESERVED.includes(name))).toEqual([]);
  });
});

describe('keyEventForLink', () => {
  it.each([
    ['a phone link', 'tel:+19195550100', 'phone_call_click'],
    ['an email link', 'mailto:web@braveneworg.com', 'email_click'],
    ['an email link with a subject', 'mailto:web@braveneworg.com?subject=Hello', 'email_click'],
    ['a link to the audit page', '/audit', 'audit_cta_click'],
    ['a campaign link to the audit page', '/audit?utm_source=newsletter#form', 'audit_cta_click'],
    ['the audit page by its full address', 'https://www.braveneworg.com/audit', 'audit_cta_click'],
    ['the audit page on the bare domain', 'https://braveneworg.com/audit', 'audit_cta_click'],
    ['a link to the quote page', '/quote', 'quote_cta_click'],
    ['the quote page with a trailing slash', '/quote/', 'quote_cta_click'],
    ['the quote page by its full address', 'https://www.braveneworg.com/quote?utm_source=x', 'quote_cta_click'],
  ])('reads %s as its key event', (_name, href, event) => {
    expect(keyEventForLink(href, PAGE)).toBe(event);
  });

  it.each([
    ['another page of the site', '/services'],
    ['the contact page', '/contact'],
    ['the pay page', '/audit/pay/' + 'a'.repeat(64)],
    ['a page that only starts like the quote page', '/quote-checklist'],
    ['another site’s audit page', 'https://example.com/audit'],
    ['another site’s quote page', 'https://example.com/quote'],
    ['an outside link', 'https://example.com/'],
    ['an in-page anchor', '#packages'],
    ['a text message link', 'sms:+19195550100'],
    ['a link that is not an address', 'http://['],
  ])('reads %s as no key event', (_name, href) => {
    expect(keyEventForLink(href, PAGE)).toBeUndefined();
  });
});

describe('sendKeyEvent', () => {
  const gtag = vi.fn();

  beforeEach(() => {
    gtag.mockClear();
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'gtag');
  });

  it('sends the event to the Google tag', () => {
    Reflect.set(globalThis, 'gtag', gtag);

    sendKeyEvent(KEY_EVENTS.phoneCall);

    expect(gtag.mock.calls).toEqual([['event', 'phone_call_click', {}]]);
  });

  it('sends what the event is worth with it', () => {
    Reflect.set(globalThis, 'gtag', gtag);

    sendKeyEvent(KEY_EVENTS.auditPayment, { value: 250, currency: 'USD' });

    expect(gtag.mock.calls).toEqual([['event', 'audit_payment', { value: 250, currency: 'USD' }]]);
  });

  // No tag on the page: the visitor refused or has not answered, or the
  // owner set no measurement ID. Nothing is sent and nothing is queued for later.
  it('does nothing on a page without the Google tag', () => {
    sendKeyEvent(KEY_EVENTS.phoneCall);

    expect([gtag.mock.calls, Reflect.get(globalThis, 'dataLayer')]).toEqual([[], undefined]);
  });
});

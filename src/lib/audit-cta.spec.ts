/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { AUDIT_CTA, isAuditHref, isAuditPath } from './audit-cta';

const PAGE = 'https://www.braveneworg.com/services';

describe('isAuditHref', () => {
  it('recognises the call to action’s own link', () => {
    expect(isAuditHref(AUDIT_CTA.href, PAGE)).toBe(true);
  });

  it.each([
    ['a relative link', 'audit'],
    ['a trailing slash', '/audit/'],
    ['a query, as a campaign link carries', '/audit?utm_source=newsletter'],
    ['a hash', '/audit#form'],
    ['the full address on this host', 'https://www.braveneworg.com/audit'],
    ['the full address with a query and a hash', 'https://www.braveneworg.com/audit?utm_source=x#form'],
    // Production serves www and redirects the bare domain to it; an editor may write either.
    ['the bare domain', 'https://braveneworg.com/audit'],
  ])('recognises %s', (_name, href) => {
    expect(isAuditHref(href, 'https://www.braveneworg.com/')).toBe(true);
  });

  it('recognises the www address from a page on the bare domain', () => {
    expect(isAuditHref('https://www.braveneworg.com/audit', 'https://braveneworg.com/')).toBe(true);
  });

  it('recognises the link on a local server, port and all', () => {
    expect(isAuditHref('http://localhost:3100/audit', 'http://localhost:3100/work')).toBe(true);
  });

  // Decision: the pay page is where a requester returns from Stripe; it is
  // never intercepted, and it decides for itself what to show.
  it.each([
    ['a pay page', '/audit/pay/' + 'a'.repeat(64)],
    ['a page that only starts the same', '/audit-checklist'],
    ['another page', '/services'],
    ['the home page', '/'],
    ['a blog post about audits', '/blog/what-a-website-audit-finds'],
    ['another site’s audit page', 'https://example.com/audit'],
    ['another port on the same host', 'https://www.braveneworg.com:8443/audit'],
    ['a phone link', 'tel:+19195550100'],
    ['an email link', 'mailto:web@braveneworg.com'],
    ['a link that is not an address', 'http://['],
    ['an empty link', ''],
  ])('leaves %s alone', (_name, href) => {
    expect(isAuditHref(href, PAGE)).toBe(false);
  });

  it('reads an empty link on the audit page itself as the audit page', () => {
    expect(isAuditHref('', 'https://www.braveneworg.com/audit')).toBe(true);
  });
});

// What a component can tell with no page address at hand: a path on this site.
describe('isAuditPath', () => {
  it.each([
    ['the call to action’s own link', AUDIT_CTA.href],
    ['a trailing slash', '/audit/'],
    ['a query, as a campaign link carries', '/audit?utm_source=newsletter'],
    ['a hash', '/audit#form'],
  ])('recognises %s', (_name, href) => {
    expect(isAuditPath(href)).toBe(true);
  });

  it.each([
    ['a pay page', '/audit/pay/' + 'a'.repeat(64)],
    ['a page that only starts the same', '/audit-checklist'],
    ['another page', '/services'],
    ['a full address, which names a site this cannot check', 'https://www.braveneworg.com/audit'],
    ['another site written without its scheme', '//example.com/audit'],
    ['a relative link, which depends on the page it is on', 'audit'],
    ['a phone link', 'tel:+19195550100'],
    ['an empty link', ''],
  ])('leaves %s alone', (_name, href) => {
    expect(isAuditPath(href)).toBe(false);
  });
});

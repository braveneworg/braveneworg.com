/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import {
  auditPayPath,
  caseStudyPath,
  DEDICATED_PAGE_SLUGS,
  estimatePath,
  HOME_SLUG,
  invoicePath,
  isPageHref,
  pagePath,
  postPath,
  QUOTE_PATH,
  servicePath,
  townPath,
} from './routes';

describe('routes', () => {
  it('serves the home page at the site root', () => {
    expect(pagePath(HOME_SLUG)).toBe('/');
  });

  it('serves every other CMS page at its slug', () => {
    expect(pagePath('privacy')).toBe('/privacy');
  });

  it('nests services, case studies, towns and posts under their sections', () => {
    expect([
      servicePath('launch-site'),
      caseStudyPath('north-carolina-pro-services'),
      townPath('wake-forest'),
      postPath('why-your-site-loses-customers'),
    ]).toEqual([
      '/services/launch-site',
      '/work/north-carolina-pro-services',
      '/web-design/wake-forest',
      '/blog/why-your-site-loses-customers',
    ]);
  });

  it('names the pages documents that have a route of their own', () => {
    expect([...DEDICATED_PAGE_SLUGS]).toEqual(['home', 'services', 'work', 'audit', 'quote', 'contact']);
  });
});

describe('auditPayPath', () => {
  it('keys the pay page by the pay token', () => {
    expect(auditPayPath('abc')).toBe('/audit/pay/abc');
  });
});

describe('invoicePath and estimatePath', () => {
  // Only the link the email carries opens a document's page: the token, never the number or the id.
  it('key each document’s page by its token', () => {
    expect([invoicePath('abc'), estimatePath('def')]).toEqual(['/invoice/abc', '/estimate/def']);
  });
});

describe('QUOTE_PATH', () => {
  it('is where the quote form is served', () => {
    expect(QUOTE_PATH).toBe('/quote');
  });
});

describe('isPageHref', () => {
  const PAGE = 'https://www.braveneworg.com/services';

  it.each([
    ['the path', '/quote'],
    ['a relative link', 'quote'],
    ['a trailing slash', '/quote/'],
    ['a query and a hash', '/quote?utm_source=newsletter#form'],
    ['the full address on this host', 'https://www.braveneworg.com/quote'],
    // Production serves www and redirects the bare domain to it; an editor may write either.
    ['the bare domain', 'https://braveneworg.com/quote'],
  ])('recognises %s as a link to the page', (_name, href) => {
    expect(isPageHref(href, 'https://www.braveneworg.com/', '/quote')).toBe(true);
  });

  it.each([
    ['a page below it', '/quote/thanks'],
    ['a page that only starts the same', '/quote-checklist'],
    ['another page', '/services'],
    ['the same path on another site', 'https://example.com/quote'],
    ['another port on the same host', 'https://www.braveneworg.com:8443/quote'],
    ['a phone link', 'tel:+19195550100'],
    ['a link that is not an address', 'http://['],
  ])('leaves %s alone', (_name, href) => {
    expect(isPageHref(href, PAGE, '/quote')).toBe(false);
  });
});

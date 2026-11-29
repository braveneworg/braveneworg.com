/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Breadcrumb, Event } from '@sentry/nextjs';

import {
  DATA_COLLECTION,
  dropAll,
  isTokenPage,
  scrubBreadcrumb,
  scrubEvent,
  scrubUrl,
  sentryDsn,
  sentryEnvironment,
  sentryIngestOrigin,
} from './sentry';

const DSN = 'https://abc123@o4501234.ingest.us.sentry.io/4507654321';

describe('DATA_COLLECTION', () => {
  it('collects no user, cookie, body, query string or local variable', () => {
    expect([
      DATA_COLLECTION.userInfo,
      DATA_COLLECTION.cookies,
      DATA_COLLECTION.httpBodies,
      DATA_COLLECTION.urlQueryParams,
      DATA_COLLECTION.stackFrameVariables,
      DATA_COLLECTION.databaseQueryData,
    ]).toEqual([false, false, [], false, false, false]);
  });

  it('keeps only the user agent of the request headers, and none of the response headers', () => {
    expect(DATA_COLLECTION.httpHeaders).toEqual({ request: { allow: ['user-agent'] }, response: false });
  });
});

describe('dropAll', () => {
  it('drops what it is handed', () => {
    expect(dropAll()).toBeNull();
  });
});

describe('sentryDsn', () => {
  it('is the DSN the owner set', () => {
    expect(sentryDsn(DSN)).toBe(DSN);
  });

  it('is trimmed', () => {
    expect(sentryDsn(`  ${DSN}\n`)).toBe(DSN);
  });

  it('is undefined when nothing is set', () => {
    expect(sentryDsn(undefined)).toBeUndefined();
  });

  it('is undefined when the value is blank', () => {
    expect(sentryDsn('   ')).toBeUndefined();
  });

  it('is undefined when the value has no public key', () => {
    expect(sentryDsn('https://o4501234.ingest.us.sentry.io/4507654321')).toBeUndefined();
  });

  it('is undefined when the value has no project id', () => {
    expect(sentryDsn('https://abc123@o4501234.ingest.us.sentry.io/')).toBeUndefined();
  });

  it('is undefined when the value is not a web address', () => {
    expect(sentryDsn('javascript://abc@x/1')).toBeUndefined();
  });

  it('is undefined when the value is not a URL', () => {
    expect(sentryDsn('not a dsn')).toBeUndefined();
  });

  it('keeps a plain-http DSN, for a local test receiver', () => {
    expect(sentryDsn('http://key@localhost:9999/1')).toBe('http://key@localhost:9999/1');
  });
});

describe('sentryIngestOrigin', () => {
  it('is the origin events are sent to, without the key', () => {
    expect(sentryIngestOrigin(DSN)).toBe('https://o4501234.ingest.us.sentry.io');
  });

  it('keeps a port', () => {
    expect(sentryIngestOrigin('http://key@localhost:9999/1')).toBe('http://localhost:9999');
  });
});

describe('sentryEnvironment', () => {
  it("is Vercel's environment when there is one", () => {
    expect(sentryEnvironment({ vercelEnv: 'preview', nodeEnv: 'production' })).toBe('preview');
  });

  it("is Node's environment off Vercel", () => {
    expect(sentryEnvironment({ vercelEnv: undefined, nodeEnv: 'development' })).toBe('development');
  });

  it('is development when neither is set', () => {
    expect(sentryEnvironment({ vercelEnv: undefined, nodeEnv: undefined })).toBe('development');
  });
});

describe('scrubUrl', () => {
  it.each([
    ['/invoice/s3cr3t-token', '/invoice/[token]'],
    ['/estimate/s3cr3t-token', '/estimate/[token]'],
    ['/audit/pay/s3cr3t-token', '/audit/pay/[token]'],
    ['/invoice/s3cr3t-token/', '/invoice/[token]/'],
  ])('hides the token in %s', (url, expected) => {
    expect(scrubUrl(url)).toBe(expected);
  });

  it('hides the token in a full address', () => {
    expect(scrubUrl('https://www.braveneworg.com/invoice/s3cr3t')).toBe('https://www.braveneworg.com/invoice/[token]');
  });

  it('drops the query string, which can hold a Checkout Session id or a preview secret', () => {
    expect(scrubUrl('https://www.braveneworg.com/audit/pay/abc?session_id=cs_live_123')).toBe(
      'https://www.braveneworg.com/audit/pay/[token]'
    );
  });

  it('drops the fragment', () => {
    expect(scrubUrl('/services#packages')).toBe('/services');
  });

  it('leaves a path without a token alone', () => {
    expect(scrubUrl('/web-design/wake-forest')).toBe('/web-design/wake-forest');
  });

  it('leaves a word that only starts like a token path alone', () => {
    expect(scrubUrl('/invoices')).toBe('/invoices');
  });
});

describe('scrubEvent', () => {
  it('hides the token in the request address', () => {
    const event: Event = { request: { url: 'https://www.braveneworg.com/invoice/s3cr3t?x=1' } };

    expect(scrubEvent(event).request?.url).toBe('https://www.braveneworg.com/invoice/[token]');
  });

  it('drops the cookies', () => {
    const event: Event = { request: { cookies: { 'payload-token': 'jwt' } } };

    expect(scrubEvent(event).request?.cookies).toBeUndefined();
  });

  it('drops the query string', () => {
    const event: Event = { request: { query_string: 'session_id=cs_live_123' } };

    expect(scrubEvent(event).request?.query_string).toBeUndefined();
  });

  it('drops what was posted, which is whatever a visitor typed into a form', () => {
    const event: Event = { request: { data: { email: 'someone@example.com' } } };

    expect(scrubEvent(event).request?.data).toBeUndefined();
  });

  it('keeps only the user agent of the request headers', () => {
    const event: Event = {
      request: {
        headers: {
          'user-agent': 'Mozilla/5.0',
          cookie: 'payload-token=jwt',
          referer: 'https://www.braveneworg.com/invoice/s3cr3t',
          'x-forwarded-for': '203.0.113.9',
        },
      },
    };

    expect(scrubEvent(event).request?.headers).toEqual({ 'user-agent': 'Mozilla/5.0' });
  });

  it('keeps the user agent whatever its case', () => {
    const event: Event = { request: { headers: { 'User-Agent': 'Mozilla/5.0' } } };

    expect(scrubEvent(event).request?.headers).toEqual({ 'User-Agent': 'Mozilla/5.0' });
  });

  it('drops the user, so no address or email is kept', () => {
    const event: Event = { user: { ip_address: '203.0.113.9', email: 'someone@example.com' } };

    expect(scrubEvent(event).user).toBeUndefined();
  });

  it('hides the token in the transaction name', () => {
    const event: Event = { transaction: '/estimate/s3cr3t' };

    expect(scrubEvent(event).transaction).toBe('/estimate/[token]');
  });

  it("hides the token in a replay's list of pages", () => {
    const event: Event & { urls?: string[] } = { urls: ['https://www.braveneworg.com/audit/pay/s3cr3t', '/'] };

    expect((scrubEvent(event) as { urls?: string[] }).urls).toEqual([
      'https://www.braveneworg.com/audit/pay/[token]',
      '/',
    ]);
  });

  it('scrubs every breadcrumb', () => {
    const event: Event = { breadcrumbs: [{ category: 'navigation', data: { to: '/invoice/s3cr3t' } }] };

    expect(scrubEvent(event).breadcrumbs).toEqual([{ category: 'navigation', data: { to: '/invoice/[token]' } }]);
  });

  it('leaves an event with nothing to scrub alone', () => {
    const event: Event = { message: 'boom', level: 'error' };

    expect(scrubEvent(event)).toEqual({ message: 'boom', level: 'error' });
  });

  it('does not change the event it was given', () => {
    const event: Event = { request: { url: '/invoice/s3cr3t' } };

    scrubEvent(event);

    expect(event.request?.url).toBe('/invoice/s3cr3t');
  });
});

describe('scrubBreadcrumb', () => {
  it('hides the token in every address it holds', () => {
    const address = '/audit/pay/s3cr3t?session_id=cs_1';
    const breadcrumb: Breadcrumb = { data: { url: address, from: address, to: address } };

    expect(scrubBreadcrumb(breadcrumb).data).toEqual({
      url: '/audit/pay/[token]',
      from: '/audit/pay/[token]',
      to: '/audit/pay/[token]',
    });
  });

  it('hides the token in the message', () => {
    const breadcrumb: Breadcrumb = { message: 'GET /invoice/s3cr3t failed' };

    expect(scrubBreadcrumb(breadcrumb).message).toBe('GET /invoice/[token] failed');
  });

  it('leaves data that is not an address alone', () => {
    const breadcrumb: Breadcrumb = { data: { status_code: 500, method: 'GET' } };

    expect(scrubBreadcrumb(breadcrumb).data).toEqual({ status_code: 500, method: 'GET' });
  });

  it('leaves a breadcrumb with no data or message alone', () => {
    expect(scrubBreadcrumb({ category: 'ui.click' })).toEqual({ category: 'ui.click' });
  });
});

describe('isTokenPage', () => {
  it.each(['/invoice/abc', '/estimate/abc', '/audit/pay/abc'])('is true for %s', (path) => {
    expect(isTokenPage(path)).toBe(true);
  });

  it.each(['/', '/audit', '/invoices', '/blog/invoice-tips'])('is false for %s', (path) => {
    expect(isTokenPage(path)).toBe(false);
  });
});

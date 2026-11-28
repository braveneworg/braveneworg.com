/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { z } from 'zod';

import { auditRequestSchema } from './audit-request';
import { HONEYPOT_FIELD } from './form-fields';

const VALID = {
  businessName: 'North Carolina Pro Services',
  websiteUrl: 'https://ncpsweb.com',
  contactName: 'Pat Owner',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  message: 'The site is slow on my phone.',
  [HONEYPOT_FIELD]: '',
};

const parse = (overrides: Record<string, unknown>): ReturnType<typeof auditRequestSchema.safeParse> =>
  auditRequestSchema.safeParse({ ...VALID, ...overrides });

const errorPaths = (overrides: Record<string, unknown>): string[] =>
  parse(overrides).error?.issues.map(({ path }) => path.join('.')) ?? [];

describe('zod configuration', () => {
  it('parses without eval, so the strict CSP is never tripped', () => {
    expect(z.config().jitless).toBe(true);
  });
});

describe('auditRequestSchema', () => {
  it('accepts a complete request', () => {
    expect(parse({}).success).toBe(true);
  });

  it('accepts a request with only the required fields', () => {
    expect(parse({ phone: '', message: '' }).success).toBe(true);
  });

  it.each([
    ['ncpsweb.com', 'https://ncpsweb.com'],
    ['http://ncpsweb.com', 'https://ncpsweb.com'],
    ['  www.ncpsweb.com/about  ', 'https://www.ncpsweb.com/about'],
    ['HTTPS://NCPSWEB.COM', 'https://ncpsweb.com'],
  ])('normalises the website %j to https', (websiteUrl, normalised) => {
    expect(parse({ websiteUrl }).data?.websiteUrl).toBe(normalised);
  });

  it.each(['', 'not a website', 'localhost', 'ftp://ncpsweb.com', 'javascript:alert(1)'])(
    'rejects the website %j',
    (websiteUrl) => {
      expect(errorPaths({ websiteUrl })).toEqual(['websiteUrl']);
    }
  );

  it.each([
    ['businessName', ''],
    ['contactName', '   '],
    ['email', 'not-an-email'],
  ])('rejects a missing or malformed %s', (field, value) => {
    expect(errorPaths({ [field]: value })).toEqual([field]);
  });

  it('trims text fields', () => {
    expect(parse({ businessName: '  NCPS  ' }).data?.businessName).toBe('NCPS');
  });

  it('rejects an overlong message', () => {
    expect(errorPaths({ message: 'x'.repeat(2001) })).toEqual(['message']);
  });

  it('requires the honeypot to be empty', () => {
    expect(errorPaths({ [HONEYPOT_FIELD]: 'I am a bot' })).toEqual([HONEYPOT_FIELD]);
  });

  it('accepts an optional Turnstile token', () => {
    expect(parse({ turnstileToken: 'token-from-widget' }).data?.turnstileToken).toBe('token-from-widget');
  });

  it('treats an empty Turnstile token as no token', () => {
    expect(parse({ turnstileToken: '' }).data?.turnstileToken).toBeUndefined();
  });

  it('reads a promo code the way the form shows it', () => {
    expect(parse({ promoCode: 'ea kwt mc' }).data?.promoCode).toBe('EAKWTMC');
  });

  it('treats an empty promo code as none', () => {
    expect(parse({ promoCode: '' }).data?.promoCode).toBeUndefined();
  });

  it('refuses a promo code that could never be one', () => {
    expect(errorPaths({ promoCode: 'FREE' })).toEqual(['promoCode']);
  });

  it('keeps where the visitor came from', () => {
    expect(
      parse({ utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'audit', referrer: 'https://google.com/' }).data
    ).toMatchObject({
      utm_source: 'google',
      utm_medium: 'cpc',
      utm_campaign: 'audit',
      referrer: 'https://google.com/',
    });
  });
});

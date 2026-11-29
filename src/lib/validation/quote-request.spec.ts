/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { HONEYPOT_FIELD } from './form-fields';
import { countWords, QUOTE_FIELDS, QUOTE_MESSAGE_MAX_WORDS, quoteRequestSchema } from './quote-request';

const VALID = {
  firstName: 'Pat',
  lastName: 'Owner',
  phone: '(919) 555-0100',
  email: 'pat@example.com',
  website: 'ncpsweb.com',
  message: 'A booking page for my salon, with online payments.',
  [HONEYPOT_FIELD]: '',
};

const parse = (overrides: Record<string, unknown>): ReturnType<typeof quoteRequestSchema.safeParse> =>
  quoteRequestSchema.safeParse({ ...VALID, ...overrides });

const errorPaths = (overrides: Record<string, unknown>): string[] =>
  parse(overrides).error?.issues.map(({ path }) => path.join('.')) ?? [];

const messages = (overrides: Record<string, unknown>): string[] =>
  parse(overrides).error?.issues.map(({ message }) => message) ?? [];

/** `count` words, each one letter, a space between them. */
const words = (count: number): string => Array.from({ length: count }, () => 'w').join(' ');

describe('countWords', () => {
  // Decision: a word is a run of non-whitespace.
  it.each([
    ['', 0],
    ['   \n\t ', 0],
    ['one', 1],
    ['  two   words ', 2],
    ['line one\nline two\r\n\tand more', 6],
    ['e-mail, co-op & 24/7', 4],
  ])('counts %j as %i', (text, count) => {
    expect(countWords(text)).toBe(count);
  });
});

describe('quoteRequestSchema', () => {
  it('accepts a complete request', () => {
    expect(parse({}).success).toBe(true);
  });

  it('accepts a request without a phone number or an existing website', () => {
    expect(parse({ phone: '', website: '' }).data).toMatchObject({ phone: undefined, website: undefined });
  });

  it.each([
    ['firstName', '  '],
    ['lastName', ''],
    ['email', 'not-an-email'],
    ['website', 'not a website'],
    ['message', '   '],
  ])('rejects a missing or malformed %s', (field, value) => {
    expect(errorPaths({ [field]: value })).toEqual([field]);
  });

  it('says what to fix, in the visitor’s words', () => {
    expect(messages({ firstName: '', lastName: '', email: 'x', website: 'x', message: '' })).toEqual([
      'Enter your first name.',
      'Enter your last name.',
      'Enter an email address, like you@example.com.',
      'Enter a website address, like example.com, or leave this empty.',
      'Tell us what you want for your website.',
    ]);
  });

  it('caps each name at 100 characters', () => {
    expect(errorPaths({ firstName: 'x'.repeat(101), lastName: 'x'.repeat(101) })).toEqual(['firstName', 'lastName']);
  });

  // The same normalising check as the audit form's website.
  it('normalises the existing website to https', () => {
    expect(parse({ website: ' http://www.ncpsweb.com/about ' }).data?.website).toBe('https://www.ncpsweb.com/about');
  });

  it('trims the names and the message', () => {
    expect(parse({ firstName: ' Pat ', lastName: ' Owner ', message: '  A new site.  ' }).data).toMatchObject({
      firstName: 'Pat',
      lastName: 'Owner',
      message: 'A new site.',
    });
  });

  // A form post carries a textarea's line breaks as CR LF; the browser-side check sees them as LF. One form for
  // both, so the two checks measure the same text and the admin and the email show what was typed.
  it('keeps a line break as one character, however the form post carried it', () => {
    expect(parse({ message: 'A new site.\r\n\r\nAnd a logo.\rSoon.' }).data?.message).toBe(
      'A new site.\n\nAnd a logo.\nSoon.'
    );
  });

  it('measures the ceiling after that, so the browser and the server agree on a message at the limit', () => {
    expect(parse({ message: `${'x'.repeat(9_999)}\r\n${'x'.repeat(10_000)}` }).success).toBe(true);
  });

  // Decision: 1,500 words. The form counts as the visitor types and never blocks; this is what refuses.
  it('takes a message of 1,500 words', () => {
    expect(parse({ message: words(QUOTE_MESSAGE_MAX_WORDS) }).success).toBe(true);
  });

  it('refuses a message one word over, and says to shorten it', () => {
    expect(messages({ message: words(QUOTE_MESSAGE_MAX_WORDS + 1) })).toEqual([
      'Shorten this to 1,500 words or fewer.',
    ]);
  });

  // A few "words" of any length would pass the word count; the ceiling bounds what is stored and emailed.
  it('refuses a message over 20,000 characters whatever its word count', () => {
    expect(errorPaths({ message: 'x'.repeat(20_001) })).toEqual(['message']);
  });

  it('rejects a filled honeypot', () => {
    expect(errorPaths({ [HONEYPOT_FIELD]: 'http://spam.example' })).toEqual([HONEYPOT_FIELD]);
  });

  it('carries the Turnstile token when the widget supplied one, and nothing when it did not', () => {
    expect([parse({ turnstileToken: 'tok' }).data?.turnstileToken, parse({}).data?.turnstileToken]).toEqual([
      'tok',
      undefined,
    ]);
  });

  it('keeps where the visitor came from', () => {
    expect(parse({ utm_source: 'google', referrer: 'https://google.com/' }).data).toMatchObject({
      utm_source: 'google',
      referrer: 'https://google.com/',
    });
  });
});

describe('QUOTE_FIELDS', () => {
  it('names the fields the form shows, so only their errors go back to it', () => {
    expect(QUOTE_FIELDS).toEqual(['firstName', 'lastName', 'phone', 'email', 'website', 'message']);
  });
});

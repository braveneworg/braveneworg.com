/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { contactMessageSchema } from './contact-message';
import { HONEYPOT_FIELD } from './form-fields';

const VALID = {
  name: 'Pat Owner',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  message: 'Can you take on a site rebuild this winter?',
  [HONEYPOT_FIELD]: '',
};

const parse = (overrides: Record<string, unknown>): ReturnType<typeof contactMessageSchema.safeParse> =>
  contactMessageSchema.safeParse({ ...VALID, ...overrides });

const errorPaths = (overrides: Record<string, unknown>): string[] =>
  parse(overrides).error?.issues.map(({ path }) => path.join('.')) ?? [];

describe('contactMessageSchema', () => {
  it('accepts a complete message', () => {
    expect(parse({}).success).toBe(true);
  });

  it('accepts a message without a phone number', () => {
    expect(parse({ phone: '' }).success).toBe(true);
  });

  it.each([
    ['name', ''],
    ['email', 'not-an-email'],
    ['message', '   '],
  ])('rejects a missing or malformed %s', (field, value) => {
    expect(errorPaths({ [field]: value })).toEqual([field]);
  });

  it('says what to fix, in the visitor’s words', () => {
    expect(parse({ name: '', email: 'x', message: '' }).error?.issues.map(({ message }) => message)).toEqual([
      'Enter your name.',
      'Enter an email address, like you@example.com.',
      'Tell us why you are writing.',
    ]);
  });

  it('trims text fields and drops an empty phone', () => {
    expect(parse({ name: '  Pat Owner  ', phone: '  ', message: '  Hello  ' }).data).toMatchObject({
      name: 'Pat Owner',
      phone: undefined,
      message: 'Hello',
    });
  });

  it('caps the message at 2000 characters', () => {
    expect(errorPaths({ message: 'x'.repeat(2001) })).toEqual(['message']);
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
});

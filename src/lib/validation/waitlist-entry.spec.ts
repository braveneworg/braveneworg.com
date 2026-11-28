/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { HONEYPOT_FIELD } from './form-fields';
import { WAITLIST_FIELDS, waitlistEntrySchema } from './waitlist-entry';

const parse = (input: Record<string, unknown>): ReturnType<typeof waitlistEntrySchema.safeParse> =>
  waitlistEntrySchema.safeParse({ email: 'pat@example.com', [HONEYPOT_FIELD]: '', ...input });

describe('waitlistEntrySchema', () => {
  it('accepts an email address alone: the phone is optional', () => {
    expect(parse({}).data).toEqual({ email: 'pat@example.com', [HONEYPOT_FIELD]: '' });
  });

  // A repeat is found by its address, so one person is one spelling.
  it('trims the address and writes it in lower case', () => {
    expect(parse({ email: '  Pat@Example.COM ' }).data?.email).toBe('pat@example.com');
  });

  it('rejects a malformed address, in the words the form shows', () => {
    expect(parse({ email: 'not-an-email' }).error?.issues[0]?.message).toBe(
      'Enter an email address, like you@example.com.'
    );
  });

  it('keeps a phone number as typed, trimmed', () => {
    expect(parse({ phone: ' (919) 555-0100 ' }).data?.phone).toBe('(919) 555-0100');
  });

  it('reads an empty phone field as no phone', () => {
    expect(parse({ phone: '' }).data?.phone).toBeUndefined();
  });

  it('refuses a phone number too long to be one', () => {
    expect(parse({ phone: '9'.repeat(41) }).error?.issues[0]?.message).toBe('Keep this under 40 characters.');
  });

  it('requires the honeypot to be empty', () => {
    expect(parse({ [HONEYPOT_FIELD]: 'I am a bot' }).error?.issues.map(({ path }) => path[0])).toEqual([
      HONEYPOT_FIELD,
    ]);
  });

  it('accepts an optional Turnstile token', () => {
    expect(parse({ turnstileToken: 'token-from-widget' }).data?.turnstileToken).toBe('token-from-widget');
  });

  it('shows two fields', () => {
    expect(WAITLIST_FIELDS).toEqual(['email', 'phone']);
  });
});

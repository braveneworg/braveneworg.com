/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { HONEYPOT_FIELD } from './form-fields';
import { PROMO_REQUEST_FIELDS, promoCodeRequestSchema } from './promo-code-request';

const parse = (input: Record<string, unknown>): ReturnType<typeof promoCodeRequestSchema.safeParse> =>
  promoCodeRequestSchema.safeParse({ email: 'pat@example.com', [HONEYPOT_FIELD]: '', ...input });

describe('promoCodeRequestSchema', () => {
  it('accepts an email address', () => {
    expect(parse({}).data?.email).toBe('pat@example.com');
  });

  it('rejects a malformed address, in the words the form shows', () => {
    expect(parse({ email: 'not-an-email' }).error?.issues[0]?.message).toBe(
      'Enter an email address, like you@example.com.'
    );
  });

  it('requires the honeypot to be empty', () => {
    expect(parse({ [HONEYPOT_FIELD]: 'I am a bot' }).error?.issues.map(({ path }) => path[0])).toEqual([
      HONEYPOT_FIELD,
    ]);
  });

  it('accepts an optional Turnstile token', () => {
    expect(parse({ turnstileToken: 'token-from-widget' }).data?.turnstileToken).toBe('token-from-widget');
  });

  it('shows one field', () => {
    expect(PROMO_REQUEST_FIELDS).toEqual(['email']);
  });
});

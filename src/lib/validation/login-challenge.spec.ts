/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { loginChallengeSchema } from './login-challenge';

describe('loginChallengeSchema', () => {
  it('accepts the token the widget wrote', () => {
    expect(loginChallengeSchema.safeParse({ turnstileToken: '0.abc' })).toMatchObject({
      success: true,
      data: { turnstileToken: '0.abc' },
    });
  });

  it.each([{}, { turnstileToken: '' }, { turnstileToken: '   ' }, { turnstileToken: 42 }])('refuses %j', (input) => {
    expect(loginChallengeSchema.safeParse(input).success).toBe(false);
  });

  it('ignores anything else the form carries', () => {
    expect(loginChallengeSchema.safeParse({ turnstileToken: 'tok', extra: 'x' })).toMatchObject({
      success: true,
      data: { turnstileToken: 'tok' },
    });
  });
});

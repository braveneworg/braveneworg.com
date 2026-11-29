/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ResendAdapterArgs } from '@payloadcms/email-resend';
import type { EmailAdapter } from 'payload';

import { ADMIN_EMAIL_FROM_ADDRESS, ADMIN_EMAIL_FROM_NAME, payloadEmail } from './payload-email';

const { adapter, resendAdapter } = vi.hoisted(() => {
  const adapter = vi.fn();

  return { adapter, resendAdapter: vi.fn((_options: ResendAdapterArgs) => adapter as unknown as EmailAdapter) };
});

vi.mock('@payloadcms/email-resend', () => ({ resendAdapter }));

describe('payloadEmail', () => {
  it('sends the admin’s email through Resend with the configured key', () => {
    payloadEmail({ RESEND_API_KEY: 're_test_placeholder' });

    expect(resendAdapter.mock.calls).toEqual([
      [
        {
          apiKey: 're_test_placeholder',
          defaultFromAddress: 'admin@braveneworg.com',
          defaultFromName: 'Brave New Org, LLC',
        },
      ],
    ]);
  });

  it('is the Resend adapter when there is a key', () => {
    expect(payloadEmail({ RESEND_API_KEY: 're_test_placeholder' })).toBe(adapter);
  });

  // Payload then logs each email instead of sending it, as in CI and a fresh clone.
  it.each([
    ['unset', {}],
    ['empty', { RESEND_API_KEY: '' }],
  ])('is off when the key is %s', (_case, env) => {
    expect(payloadEmail(env)).toBeUndefined();
  });

  it('never builds an adapter around a missing key', () => {
    payloadEmail({});

    expect(resendAdapter).not.toHaveBeenCalled();
  });

  it('sends from the admin address under the legal name', () => {
    expect([ADMIN_EMAIL_FROM_NAME, ADMIN_EMAIL_FROM_ADDRESS]).toEqual(['Brave New Org, LLC', 'admin@braveneworg.com']);
  });
});

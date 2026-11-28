/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { checkoutSessionMetadataSchema, payTokenSchema } from './audit-payment';

describe('payTokenSchema', () => {
  it('accepts the 64 hex characters the action issues', () => {
    expect(payTokenSchema.safeParse('a'.repeat(64)).success).toBe(true);
  });

  it.each([
    ['too short', 'abc'],
    ['uppercase', 'A'.repeat(64)],
    ['not hex', 'g'.repeat(64)],
    ['a document id', '672f1a2b3c4d5e6f7a8b9c0d'],
    ['empty', ''],
  ])('rejects %s', (_, value) => {
    expect(payTokenSchema.safeParse(value).success).toBe(false);
  });
});

describe('checkoutSessionMetadataSchema', () => {
  it('reads the request id the session was created with', () => {
    expect(checkoutSessionMetadataSchema.safeParse({ auditRequestId: 'a1', other: 'x' })).toMatchObject({
      success: true,
      data: { auditRequestId: 'a1' },
    });
  });

  it('refuses metadata without a request id, so a stray session is ignored', () => {
    expect(checkoutSessionMetadataSchema.safeParse({}).success).toBe(false);
  });

  it('refuses a null metadata object, which Stripe sends for some sessions', () => {
    expect(checkoutSessionMetadataSchema.safeParse(null).success).toBe(false);
  });
});

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { documentTokenSchema, invoicePaySchema, invoiceSessionMetadataSchema } from './invoicing';

describe('documentTokenSchema', () => {
  it('takes 32 random bytes as hex, the shape every document is given', () => {
    expect(documentTokenSchema.safeParse('a'.repeat(64)).success).toBe(true);
  });

  // The invoice number is shown for the client to quote, and opens nothing.
  it.each(['INV-1001', 'a'.repeat(63), 'A'.repeat(64), '', `${'a'.repeat(64)}/../x`])('refuses %j', (token) => {
    expect(documentTokenSchema.safeParse(token).success).toBe(false);
  });
});

describe('invoiceSessionMetadataSchema', () => {
  it('reads the invoice a Checkout Session pays for', () => {
    expect(invoiceSessionMetadataSchema.safeParse({ invoiceId: 'i1', promoCode: 'TWKWTMC' })).toMatchObject({
      success: true,
      data: { invoiceId: 'i1' },
    });
  });

  it.each([{}, { invoiceId: '' }, { auditRequestId: 'a1' }, null])('refuses %j, which names no invoice', (metadata) => {
    expect(invoiceSessionMetadataSchema.safeParse(metadata).success).toBe(false);
  });
});

describe('invoicePaySchema', () => {
  const TOKEN = 'a'.repeat(64);

  // What the pay button posts: which invoice, and the two fields every gated form carries.
  it('reads the invoice’s token and the Turnstile token', () => {
    expect(invoicePaySchema.safeParse({ token: TOKEN, turnstileToken: 'xyz', fax_number: '' })).toMatchObject({
      success: true,
      data: { token: TOKEN, turnstileToken: 'xyz' },
    });
  });

  it('refuses what is not a token', () => {
    expect(invoicePaySchema.safeParse({ token: 'INV-1001' }).success).toBe(false);
  });

  it('refuses a filled honeypot', () => {
    expect(invoicePaySchema.safeParse({ token: TOKEN, fax_number: 'bot' }).success).toBe(false);
  });
});

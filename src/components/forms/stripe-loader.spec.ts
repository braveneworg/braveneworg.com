/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment happy-dom
import { loadStripe } from '@stripe/stripe-js/pure';

import { stripeFor } from './stripe-loader';

// Only the entry point without the import side effect is replaced: the bare package would add Stripe's script.
vi.mock('@stripe/stripe-js/pure', () => ({ loadStripe: vi.fn(async () => ({})) }));

describe('stripeFor', () => {
  // As Stripe asks: one load per publishable key, never one per render.
  it('loads Stripe.js once for a publishable key, however often it is asked', () => {
    const first = stripeFor('pk_test_once');
    const second = stripeFor('pk_test_once');

    expect({ same: first === second, loads: vi.mocked(loadStripe).mock.calls }).toEqual({
      same: true,
      loads: [['pk_test_once']],
    });
  });

  it('loads again for another key', () => {
    stripeFor('pk_test_a');
    stripeFor('pk_test_b');

    expect(vi.mocked(loadStripe).mock.calls).toEqual([['pk_test_a'], ['pk_test_b']]);
  });

  it('adds no Stripe script to the page by being imported', () => {
    expect([...document.querySelectorAll('script')].filter(({ src }) => src.includes('stripe'))).toEqual([]);
  });
});

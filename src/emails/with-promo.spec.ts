/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { withPromo } from './with-promo';

describe('withPromo', () => {
  it('names the code and the percent after the price', () => {
    expect(withPromo('$167.50', { code: 'EAKWTMC', percent: 33 })).toBe('$167.50 with promo code EAKWTMC (33% off)');
  });

  it('is the price alone without a code', () => {
    expect(withPromo('$250', undefined)).toBe('$250');
  });
});

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { formatUsd, formatUsdExact } from './format-usd';

describe('formatUsd', () => {
  it('writes a whole-dollar price without cents, as the site does', () => {
    expect(formatUsd(250)).toBe('$250');
  });

  it('keeps cents when there are any', () => {
    expect(formatUsd(149.5)).toBe('$149.50');
  });

  it('groups thousands', () => {
    expect(formatUsd(4500)).toBe('$4,500');
  });
});

describe('formatUsdExact', () => {
  // A column of costs reads as a column only when every one shows its cents.
  it('always writes the cents, as an invoice does', () => {
    expect([formatUsdExact(1200), formatUsdExact(375.5), formatUsdExact(0)]).toEqual(['$1,200.00', '$375.50', '$0.00']);
  });
});

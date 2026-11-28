/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { lowestUsd } from './lowest-usd';

describe('lowestUsd', () => {
  it('reads the dollar amount in a price', () => {
    expect(lowestUsd('$250')).toBe(250);
  });

  it('reads an amount written with a comma', () => {
    expect(lowestUsd('from $14,000')).toBe(14000);
  });

  it('reads the cents of an amount that has them', () => {
    expect(lowestUsd('$149.50/mo')).toBe(149.5);
  });

  it('is the lowest of several amounts, wherever it stands', () => {
    expect(lowestUsd('$299/mo (Plus: 5 hrs, priority response) · $149/mo (Essential)')).toBe(149);
  });

  it('reads an amount that ends a sentence or a clause', () => {
    expect([lowestUsd('A website audit is $250.'), lowestUsd('$4,500, then $149/mo')]).toEqual([250, 149]);
  });

  it('is null for a price that names no dollar amount', () => {
    expect(lowestUsd('pass-through plus 15%')).toBeNull();
  });
});

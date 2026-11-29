/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { toTelHref } from './phone';

describe('toTelHref', () => {
  it('turns a displayed US number into an E.164 tel: link', () => {
    expect(toTelHref('(919) 555-0100')).toBe('tel:+19195550100');
  });

  it('keeps a number that already carries the country code', () => {
    expect(toTelHref('+1 919 555 0100')).toBe('tel:+19195550100');
  });

  it('keeps any other digit string as it is', () => {
    expect(toTelHref('555-0100')).toBe('tel:5550100');
  });
});

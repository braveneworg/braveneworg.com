/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { fullName } from './full-name';

describe('fullName', () => {
  it('is the first name, a space and the last name', () => {
    expect(fullName({ firstName: 'Pat', lastName: 'Owner' })).toBe('Pat Owner');
  });

  it('is whichever name there is when one is missing', () => {
    expect([fullName({ firstName: 'Pat' }), fullName({ lastName: 'Owner' }), fullName({})]).toEqual([
      'Pat',
      'Owner',
      '',
    ]);
  });

  it('reads a name stored as nothing as missing', () => {
    expect(fullName({ firstName: null, lastName: 'Owner' })).toBe('Owner');
  });
});

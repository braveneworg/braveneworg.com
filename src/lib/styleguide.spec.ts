/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { styleguideEnabled } from './styleguide';

describe('styleguideEnabled', () => {
  it.each(['development', 'test'])('is on in %s', (nodeEnv) => {
    expect(styleguideEnabled(nodeEnv)).toBe(true);
  });

  it('is off in production', () => {
    expect(styleguideEnabled('production')).toBe(false);
  });
});

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { AccessArgs } from 'payload';

import { anyone } from './anyone';

describe('anyone', () => {
  it('lets a visitor with no session through', () => {
    expect(anyone({ req: { user: null } } as unknown as AccessArgs)).toBe(true);
  });
});

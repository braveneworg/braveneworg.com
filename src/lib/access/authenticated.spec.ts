/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { AccessArgs } from 'payload';

import { authenticated } from './authenticated';

const argsFor = (user: object | null): AccessArgs => ({ req: { user } }) as unknown as AccessArgs;

describe('authenticated', () => {
  it('allows a logged-in admin user', () => {
    expect(authenticated(argsFor({ id: 'user-1', email: 'owner@example.com' }))).toBe(true);
  });

  it('refuses a visitor with no session', () => {
    expect(authenticated(argsFor(null))).toBe(false);
  });
});

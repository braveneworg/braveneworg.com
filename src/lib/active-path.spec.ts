/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { isActivePath } from './active-path';

describe('isActivePath', () => {
  it('matches the page itself', () => {
    expect(isActivePath('/work', '/work')).toBe(true);
  });

  // A case study under /work keeps Work lit, the way a reader thinks of the section.
  it('matches a page nested under the link', () => {
    expect(isActivePath('/work/north-carolina-pro-services', '/work')).toBe(true);
  });

  it('does not match a sibling that merely shares a prefix', () => {
    expect(isActivePath('/workshops', '/work')).toBe(false);
  });

  it('does not match another section', () => {
    expect(isActivePath('/about', '/work')).toBe(false);
  });

  // Every path is nested under the home page; only the home page itself lights a home link.
  it('matches the home link on the home page alone', () => {
    expect([isActivePath('/', '/'), isActivePath('/work', '/')]).toEqual([true, false]);
  });
});

// In production the server renders the home page with `usePathname()` set to
// `/index`, the root route's internal name, and the client hydrates with the
// same value. The home link stays lit under that spelling too.
describe('isActivePath with the root route’s internal name', () => {
  it('matches the home link on /index', () => {
    expect(isActivePath('/index', '/')).toBe(true);
  });

  it('matches no other link on /index', () => {
    expect(isActivePath('/index', '/work')).toBe(false);
  });
});

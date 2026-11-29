/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { inLanes } from '../e2e/sitemap';

/**
 * `e2e/stripe.spec.ts` walks the sitemap on several pages at once, each page
 * taking one lane of routes. A route left out of every lane is a route the
 * spec no longer checks, and nothing in its output would say so: the run would
 * be green and shorter.
 */
describe('inLanes', () => {
  const ROUTES = ['/', '/services', '/work', '/audit', '/contact', '/blog', '/about'];

  it('hands every route to exactly one lane', () => {
    expect(inLanes(ROUTES, 3).flat().toSorted()).toEqual(ROUTES.toSorted());
  });

  it('keeps the lanes within one route of each other', () => {
    expect(inLanes(ROUTES, 3).map(({ length }) => length)).toEqual([3, 2, 2]);
  });

  it('opens no lane it has no route for', () => {
    expect(inLanes(['/', '/services'], 4)).toEqual([['/'], ['/services']]);
  });

  it('opens no lane at all for no routes', () => {
    expect(inLanes([], 4)).toEqual([]);
  });
});

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { robotsTxt } from '@/lib/seo/indexing';

import robots from './robots';

describe('robots', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');
  });

  // What the file says is the site's one indexing switch's to decide (`src/lib/seo/indexing.ts`): every crawler
  // kept out while the site is closed, and let in, with the sitemap named, once it is open.
  it('answers crawlers as the site’s indexing switch does, with the sitemap on the configured host', () => {
    expect(robots()).toEqual(robotsTxt('https://braveneworg.test/sitemap.xml'));
  });
});

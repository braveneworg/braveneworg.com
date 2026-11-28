/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, test } from '@playwright/test';

import { sitemapPaths } from './sitemap';

/** What a route may take: the budget a test of its own would get. */
const ROUTE_BUDGET_MS = 30_000;

/**
 * A link shared from any page shows a card. Next writes `og:image` from an
 * `opengraph-image` file only for the segment the file is in, and a page's
 * own `openGraph` replaces its parent's whole, so a page with no card file
 * has to carry the site card on itself (`parentCard`,
 * `src/lib/seo/metadata.ts`). A unit test hands the page a parent it made
 * up; only the served page shows what Next resolved.
 */
test('every sitemap route names a card that the site serves as a PNG', async ({ page, request }) => {
  const paths = await sitemapPaths(request);
  const misses: string[] = [];

  expect(paths.length).toBeGreaterThan(0);

  // One test walks every route, so its budget grows with the live sitemap.
  test.setTimeout(paths.length * ROUTE_BUDGET_MS);

  for (const path of paths) {
    await test.step(path, async () => {
      await page.goto(path);
      const cards = await page
        .locator('meta[property="og:image"]')
        .evaluateAll((tags) => tags.map((tag) => tag.getAttribute('content') ?? ''));
      const [card = ''] = cards;

      // The tag holds an absolute URL on the configured host; the request goes to the server under test.
      const { pathname, search } = URL.canParse(card) ? new URL(card) : { pathname: '', search: '' };
      const served = pathname ? await request.get(`${pathname}${search}`) : null;
      const type = served?.ok() ? (served.headers()['content-type'] ?? '') : 'not served';

      misses.push(
        ...(cards.length === 1 ? [] : [`${path}: ${cards.length} og:image tags`]),
        ...(type.startsWith('image/png') ? [] : [`${path}: the card "${card}" is ${type}`])
      );
    });
  }

  expect(misses).toEqual([]);
});

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, test } from '@playwright/test';

import { sitemapPaths } from './sitemap';

/** What a route may take: the budget a test of its own would get. */
const ROUTE_BUDGET_MS = 30_000;

test('the skip link lands on the first h1 of every sitemap route', async ({ page, request }) => {
  const paths = await sitemapPaths(request);
  const misses: string[] = [];

  expect(paths.length).toBeGreaterThan(0);

  // One test walks every route, so its budget grows with the live sitemap.
  test.setTimeout(paths.length * ROUTE_BUDGET_MS);

  for (const path of paths) {
    await test.step(path, async () => {
      await page.goto(path);
      const href = (await page.getByRole('link', { name: 'Skip to content' }).getAttribute('href')) ?? '';

      // A fragment lands on the first element with its id, so that element has to be the page's first h1.
      const lands = await page.evaluate((fragment) => {
        const target = document.getElementById(fragment.slice(1));

        return target !== null && target === document.querySelector('h1');
      }, href);

      misses.push(...(lands ? [] : [`${path}: ${href} is not the first h1`]));
    });
  }

  expect(misses).toEqual([]);
});

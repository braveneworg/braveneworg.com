/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { type APIRequestContext, expect, test } from '@playwright/test';

import { adminToken } from './admin';
import { sitemapPaths } from './sitemap';

/** A price token nothing wrote a price over: `{{auditPrice}}`, `{{ rebuildPrice }}`. */
const UNRESOLVED_TOKEN = /\{\{\s*\w*Price\s*\}\}/;

/** The price setting the second test changes: no other test reads the Growth Site's price. */
const PACKAGE_PATH = '/services/growth-site';
const RAISED = { setting: 15_000, shown: 'from $15,000' };

interface PriceSettings {
  growthSitePrice: number;
}

const savePrice = async (request: APIRequestContext, token: string, growthSitePrice: number): Promise<void> => {
  const saved = await request.post('/api/globals/pricing', {
    data: { growthSitePrice },
    headers: { Authorization: `JWT ${token}` },
  });

  expect(saved.ok()).toBe(true);
};

// The markup, not the rendered page: a token left in a description, a feed
// link or the search markup is as wrong as one left in a paragraph.
test('no sitemap route shows a price token in place of a price', async ({ request }) => {
  const paths = await sitemapPaths(request);
  const misses: string[] = [];

  expect(paths.length).toBeGreaterThan(0);

  for (const path of paths) {
    const html = await (await request.get(path)).text();
    const [token] = UNRESOLVED_TOKEN.exec(html) ?? [];

    misses.push(...(token === undefined ? [] : [`${path}: ${token}`]));
  }

  expect(misses).toEqual([]);
});

test('a price changed in Pricing changes on the page and in its search markup', async ({ page, request }) => {
  const token = adminToken();
  const { growthSitePrice: original } = (await (await request.get('/api/globals/pricing')).json()) as PriceSettings;

  await savePrice(request, token, RAISED.setting);

  try {
    // The save expires the cached read; the reload after it shows the new price.
    await expect(async () => {
      await page.goto(PACKAGE_PATH);
      await expect(page.getByRole('main')).toContainText(RAISED.shown, { timeout: 1_000 });
    }).toPass({ timeout: 30_000 });

    const offers = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) => scripts.map(({ textContent }) => textContent ?? ''));

    expect(offers.filter((markup) => markup.includes(`"price":${RAISED.setting}`))).toHaveLength(1);
  } finally {
    await savePrice(request, token, original);
  }
});

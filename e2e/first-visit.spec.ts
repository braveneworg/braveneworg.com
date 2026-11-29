/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { type Browser, expect, test } from '@playwright/test';

import { inLanes, sitemapPaths } from './sitemap';

/** What a route may take: the budget a test of its own would get. */
const ROUTE_BUDGET_MS = 30_000;

/** How many browsers' worth of first visits run side by side. */
const LANES = 4;

/**
 * How many times a browser that has never been to the site asks for `path`
 * before it has the page. A browser remembers which client hints an origin
 * asked for, so only a context of its own is a first visit.
 */
const documentRequests = async (browser: Browser, path: string): Promise<number> => {
  const context = await browser.newContext();

  try {
    const page = await context.newPage();
    let requests = 0;

    page.on('request', (request) => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
        requests += 1;
      }
    });
    await page.goto(path);

    return requests;
  } finally {
    await context.close();
  }
};

// `withPayload` sends `Critical-CH: Sec-CH-Prefers-Color-Scheme` on every path, for the admin's theme. A browser
// that did not send a critical hint drops the response and asks for the page again: every first visit, and every
// Lighthouse run, waited for the server twice. `next.config.ts` leaves the hint to the admin.
test('a first visit asks for each sitemap route once', async ({ browser, request }) => {
  const paths = await sitemapPaths(request);
  const askedAgain: string[] = [];

  expect(paths.length).toBeGreaterThan(0);

  // One test walks every route, so its budget grows with the live sitemap.
  test.setTimeout(paths.length * ROUTE_BUDGET_MS);

  await Promise.all(
    inLanes(paths, LANES).map(async (lane) => {
      for (const path of lane) {
        await test.step(path, async () => {
          const requests = await documentRequests(browser, path);

          askedAgain.push(...(requests === 1 ? [] : [`${path}: asked for ${requests} times`]));
        });
      }
    })
  );

  expect(askedAgain).toEqual([]);
});

// The admin renders in the visitor's colour scheme from its first response, and needs the hint for it.
test('the admin still asks for the colour scheme', async ({ request }) => {
  const response = await request.get('/admin/login', { maxRedirects: 0 });

  expect(response.headers()['critical-ch']).toBe('Sec-CH-Prefers-Color-Scheme');
});

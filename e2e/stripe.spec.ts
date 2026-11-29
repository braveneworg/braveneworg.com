/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, type Page, test } from '@playwright/test';

import { inLanes, sitemapPaths } from './sitemap';

/** What a route may take: the budget a test of its own would get. */
const ROUTE_BUDGET_MS = 30_000;

/** Every domain Stripe.js loads from, frames or reports to. */
const STRIPE_DOMAINS = ['stripe.com', 'stripe.network'];

const isStripe = ({ hostname }: URL): boolean =>
  STRIPE_DOMAINS.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));

/**
 * Answers every Stripe host with an empty script, so the run never leaves the
 * machine, and returns the list those requests are added to. The stand-in
 * sets no cookie; the requests are the evidence. Stripe.js sets `__stripe_mid`
 * and `__stripe_sid` as soon as it runs on a page, so a page that never asks
 * for it never gets them.
 */
const watchStripe = async (page: Page): Promise<string[]> => {
  const requests: string[] = [];

  await page.route(isStripe, async (route) => {
    requests.push(route.request().url());
    await route.fulfill({ contentType: 'application/javascript', body: '' });
  });

  return requests;
};

/**
 * How many pages walk the sitemap side by side. A route's turn is mostly a
 * wait: the network counts as idle after half a second of nothing, so one
 * page taking every route in turn spent most of the test waiting, and this
 * was the longest test of the suite. Each lane has a browser context of its
 * own, because cookies belong to a context and a cookie has to be traced to
 * the route that set it.
 */
const LANES = 4;

// Decision: the site sets no cookie for a visitor, and the privacy policy
// says Stripe's arrive "when you pay for an audit". The payment form's module
// is evaluated on pages that never render it, so an import that loads
// Stripe.js as a side effect loaded it on every one of them.
test('no sitemap route asks for Stripe.js or sets a cookie before the payment form is opened', async ({
  browser,
  request,
  baseURL,
}) => {
  const paths = await sitemapPaths(request);
  const misses: string[] = [];

  expect(paths.length).toBeGreaterThan(0);

  // One test walks every route, so its budget grows with the live sitemap.
  test.setTimeout(paths.length * ROUTE_BUDGET_MS);

  await Promise.all(
    inLanes(paths, LANES).map(async (lane) => {
      // A context made in a test takes the config's options: the base URL, and the visitor who refused analytics.
      const context = await browser.newContext();

      try {
        const page = await context.newPage();
        const requests = await watchStripe(page);

        for (const path of lane) {
          await test.step(path, async () => {
            const before = requests.length;

            // Links are prefetched as they come into view, so the whole page is brought into view first.
            await page.goto(path);
            await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
            await page.waitForLoadState('networkidle');

            const asked = requests.slice(before).map((url) => new URL(url).hostname);
            const cookies = (await context.cookies(baseURL)).map(({ name }) => name);

            misses.push(...[...new Set(asked)].map((hostname) => `${path}: requested ${hostname}`));
            misses.push(...cookies.map((name) => `${path}: cookie ${name}`));
            await context.clearCookies();
          });
        }
      } finally {
        await context.close();
      }
    })
  );

  expect(misses).toEqual([]);
});

import { expect, type Page, test } from '@playwright/test';

import { sitemapPaths } from './sitemap';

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

// Decision: the site sets no cookie for a visitor, and the privacy policy
// says Stripe's arrive "when you pay for an audit". The payment form's module
// is evaluated on pages that never render it, so an import that loads
// Stripe.js as a side effect loaded it on every one of them.
test('no sitemap route asks for Stripe.js or sets a cookie before the payment form is opened', async ({
  page,
  context,
  request,
  baseURL,
}) => {
  const paths = await sitemapPaths(request);
  const requests = await watchStripe(page);
  const misses: string[] = [];

  expect(paths.length).toBeGreaterThan(0);

  // One test walks every route, so its budget grows with the live sitemap.
  test.setTimeout(paths.length * ROUTE_BUDGET_MS);

  for (const path of paths) {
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

  expect(misses).toEqual([]);
});

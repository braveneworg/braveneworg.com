import AxeBuilder from '@axe-core/playwright';
import { type APIRequestContext, expect, test } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const LOC = /<loc>([^<]+)<\/loc>/g;

/** What a route may take: the budget a test of its own would get. */
const ROUTE_BUDGET_MS = 30_000;

/** Every public route, from the sitemap the site publishes. */
const sitemapPaths = async (request: APIRequestContext): Promise<string[]> => {
  const xml = await (await request.get('/sitemap.xml')).text();

  return [...xml.matchAll(LOC)].map(([, loc = '']) => new URL(loc).pathname);
};

test('axe finds no WCAG 2.2 AA violations on any sitemap route', async ({ page, request }) => {
  const paths = await sitemapPaths(request);
  const violations: string[] = [];

  expect(paths.length).toBeGreaterThan(0);

  // One test walks every route, so the list can come from the live sitemap.
  // Its budget has to grow with that list: a flat 30 s for all of them ran out
  // on a slow runner.
  test.setTimeout(paths.length * ROUTE_BUDGET_MS);

  for (const path of paths) {
    await test.step(path, async () => {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      violations.push(...results.violations.map(({ id, nodes }) => `${path}: ${id} (${nodes.length})`));
    });
  }

  expect(violations).toEqual([]);
});

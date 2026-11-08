import AxeBuilder from '@axe-core/playwright';
import { type APIRequestContext, expect, test } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const LOC = /<loc>([^<]+)<\/loc>/g;

/** Every public route, from the sitemap the site publishes. */
const sitemapPaths = async (request: APIRequestContext): Promise<string[]> => {
  const xml = await (await request.get('/sitemap.xml')).text();

  return [...xml.matchAll(LOC)].map(([, loc = '']) => new URL(loc).pathname);
};

test('axe finds no WCAG 2.2 AA violations on any sitemap route', async ({ page, request }) => {
  const paths = await sitemapPaths(request);
  const violations: string[] = [];

  expect(paths.length).toBeGreaterThan(0);

  for (const path of paths) {
    await test.step(path, async () => {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      violations.push(...results.violations.map(({ id, nodes }) => `${path}: ${id} (${nodes.length})`));
    });
  }

  expect(violations).toEqual([]);
});

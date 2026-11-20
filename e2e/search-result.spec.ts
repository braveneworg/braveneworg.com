import { expect, test } from '@playwright/test';

import { sitemapPaths } from './sitemap';

/** What a route may take: the budget a test of its own would get. */
const ROUTE_BUDGET_MS = 30_000;

/** A search result shows about this much of a description before cutting it off. */
const DESCRIPTION_LENGTH = { min: 70, max: 160 };

interface Snippet {
  path: string;
  title: string;
  description: string;
  canonical: string;
  robots: string[];
}

/** Each value that more than one route has, with the routes that share it. */
const shared = (snippets: Snippet[], value: (snippet: Snippet) => string): string[] =>
  [...Map.groupBy(snippets, value)]
    .filter(([, group]) => group.length > 1)
    .map(([text, group]) => `${group.map(({ path }) => path).join(', ')}: "${text}"`);

/**
 * What a search engine reads of each page before anything else: a title and
 * a description of its own, its own address as the canonical one, and leave
 * to index it. The town pages once shared the home page's description, the
 * blog had none, and a canonical on the layout was inherited by every page
 * without one; each of those was right in a unit test of the page alone.
 */
test('every sitemap route has a title, a description and a canonical URL of its own', async ({ page, request }) => {
  const paths = await sitemapPaths(request);
  const snippets: Snippet[] = [];

  expect(paths.length).toBeGreaterThan(0);

  // One test walks every route, so its budget grows with the live sitemap.
  test.setTimeout(paths.length * ROUTE_BUDGET_MS);

  for (const path of paths) {
    await test.step(path, async () => {
      await page.goto(path);

      snippets.push({
        path,
        title: await page.title(),
        description: (await page.locator('meta[name="description"]').getAttribute('content')) ?? '',
        canonical: (await page.locator('link[rel="canonical"]').getAttribute('href')) ?? '',
        robots: await page
          .locator('meta[name="robots"]')
          .evaluateAll((tags) => tags.map((tag) => tag.getAttribute('content') ?? '')),
      });
    });
  }

  // The canonical is absolute on the configured host; the path is what has to be the page's own.
  const pathOf = (url: string): string => (URL.canParse(url) ? new URL(url).pathname : url);

  expect({
    sharedTitles: shared(snippets, ({ title }) => title),
    sharedDescriptions: shared(snippets, ({ description }) => description),
    descriptionsOffLength: snippets
      .filter(
        ({ description }) =>
          description.length < DESCRIPTION_LENGTH.min ||
          description.length > DESCRIPTION_LENGTH.max ||
          description.includes('\n')
      )
      .map(({ path, description }) => `${path} (${description.length}): "${description}"`),
    canonicalsElsewhere: snippets
      .filter(({ path, canonical }) => pathOf(canonical) !== path)
      .map(({ path, canonical }) => `${path} names ${canonical}`),
    notIndexable: snippets
      .filter(({ robots }) => robots.length !== 1 || robots[0] !== 'index, follow')
      .map(({ path, robots }) => `${path}: ${robots.join(' | ')}`),
  }).toEqual({
    sharedTitles: [],
    sharedDescriptions: [],
    descriptionsOffLength: [],
    canonicalsElsewhere: [],
    notIndexable: [],
  });
});

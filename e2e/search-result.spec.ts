/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, test } from '@playwright/test';

import { robotsContent, SITE_INDEXABLE } from '../src/lib/seo/indexing';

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
  /** The `X-Robots-Tag` the page was served with, or nothing. */
  robotsHeader: string | undefined;
}

/** Each value that more than one route has, with the routes that share it. */
const shared = (snippets: Snippet[], value: (snippet: Snippet) => string): string[] =>
  [...Map.groupBy(snippets, value)]
    .filter(([, group]) => group.length > 1)
    .map(([text, group]) => `${group.map(({ path }) => path).join(', ')}: "${text}"`);

/**
 * What a search engine reads of each page before anything else: a title and
 * a description of its own, its own address as the canonical one, and the
 * answer of the site's indexing switch (`src/lib/seo/indexing.ts`), once in
 * its robots tag and once in the response's header: `noindex, nofollow` in
 * both while the site is closed to search engines, `index, follow` and no
 * header once it is open. The town pages once shared the home page's
 * description, the blog had none, and a canonical on the layout was inherited
 * by every page without one; each of those was right in a unit test of the
 * page alone.
 */
test('every sitemap route has a title, a description and a canonical URL of its own', async ({ page, request }) => {
  const paths = await sitemapPaths(request);
  const snippets: Snippet[] = [];

  expect(paths.length).toBeGreaterThan(0);

  // One test walks every route, so its budget grows with the live sitemap.
  test.setTimeout(paths.length * ROUTE_BUDGET_MS);

  for (const path of paths) {
    await test.step(path, async () => {
      const response = await page.goto(path);

      snippets.push({
        path,
        title: await page.title(),
        description: (await page.locator('meta[name="description"]').getAttribute('content')) ?? '',
        canonical: (await page.locator('link[rel="canonical"]').getAttribute('href')) ?? '',
        robots: await page
          .locator('meta[name="robots"]')
          .evaluateAll((tags) => tags.map((tag) => tag.getAttribute('content') ?? '')),
        robotsHeader: response?.headers()['x-robots-tag'],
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
    robotsTagsOffTheSwitch: snippets
      .filter(({ robots }) => robots.length !== 1 || robots[0] !== robotsContent())
      .map(({ path, robots }) => `${path}: ${robots.join(' | ')}`),
    robotsHeadersOffTheSwitch: snippets
      .filter(({ robotsHeader }) => robotsHeader !== (SITE_INDEXABLE ? undefined : robotsContent()))
      .map(({ path, robotsHeader }) => `${path}: ${robotsHeader}`),
  }).toEqual({
    sharedTitles: [],
    sharedDescriptions: [],
    descriptionsOffLength: [],
    canonicalsElsewhere: [],
    robotsTagsOffTheSwitch: [],
    robotsHeadersOffTheSwitch: [],
  });
});

/** The lines of `robots.txt` that let a crawler in or keep it out. */
const CRAWL_RULE = /^(?:allow|disallow):/i;

/**
 * `robots.txt` as it is served answers for the same switch: every crawler
 * kept out of every path while the site is closed, and let into everything
 * but the admin, the API and the styleguide once it is open.
 */
test('robots.txt lets crawlers in or keeps them out as the indexing switch says', async ({ request }) => {
  const lines = (await (await request.get('/robots.txt')).text()).split('\n').map((line) => line.trim());

  expect(lines.filter((line) => CRAWL_RULE.test(line))).toEqual(
    SITE_INDEXABLE ? ['Allow: /', 'Disallow: /admin', 'Disallow: /api', 'Disallow: /styleguide'] : ['Disallow: /']
  );
});

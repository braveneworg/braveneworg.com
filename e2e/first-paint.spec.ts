/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, type Page, test } from '@playwright/test';

import { sitemapPaths } from './sitemap';

/** What a route may take: the budget a test of its own would get. */
const ROUTE_BUDGET_MS = 30_000;

interface DocumentAlone {
  /** Whether the page's own styles reached it: `<body>` is a flex column by a class of the stylesheet. */
  styled: boolean;
  /** What the head holds the first paint for: the `href` of each `rel="expect"` link that blocks rendering. */
  holds: (string | null)[];
  /** The page's last element, as a fragment. Next writes its scripts after it, and they are not painted. */
  lastElement: string;
}

/**
 * `path` as its document alone draws it: every other request is refused, so
 * no stylesheet, font or script arrives and nothing is hydrated.
 */
const documentAlone = async (page: Page, path: string): Promise<DocumentAlone> => {
  await page.goto(path, { waitUntil: 'domcontentloaded' });

  return page.evaluate(() => ({
    styled: getComputedStyle(document.body).display === 'flex',
    holds: [...document.head.querySelectorAll('link[rel="expect"][blocking="render"]')].map((link) =>
      link.getAttribute('href')
    ),
    lastElement: `#${[...document.body.children].findLast(({ tagName }) => tagName !== 'SCRIPT')?.id}`,
  }));
};

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => (route.request().isNavigationRequest() ? route.continue() : route.abort()));
});

// PageSpeed Insights' phone run draws a page at once only when its document is enough to paint it, and a second
// or two later when a stylesheet has to be fetched first. `inlineCss` in `next.config.ts` writes the styles into
// the page; it does so in a production build only, which is why this is held here and not in a unit spec.
// See `docs/lessons/tooling/pagespeed-gives-a-phone-page-one-prompt-frame.md`.
test('every sitemap route is styled by its document alone', async ({ page, request }) => {
  const paths = await sitemapPaths(request);
  const unstyled: string[] = [];

  expect(paths.length).toBeGreaterThan(0);

  // One test walks every route, so its budget grows with the live sitemap.
  test.setTimeout(paths.length * ROUTE_BUDGET_MS);

  for (const path of paths) {
    await test.step(path, async () => {
      const { styled } = await documentAlone(page, path);

      unstyled.push(...(styled ? [] : [path]));
    });
  }

  expect(unstyled).toEqual([]);
});

// With its styles in the page a browser has nothing to wait for and paints whatever has arrived: a header with
// no hero under it, then a hero that grows, each a layout shift. The head holds the first paint for the page's
// last element (`WaitForPageEnd`, `PageEnd`).
test('every sitemap route holds its first paint for its last element', async ({ page, request }) => {
  const paths = await sitemapPaths(request);
  const paintedEarly: string[] = [];

  expect(paths.length).toBeGreaterThan(0);

  test.setTimeout(paths.length * ROUTE_BUDGET_MS);

  for (const path of paths) {
    await test.step(path, async () => {
      const { holds, lastElement } = await documentAlone(page, path);
      const held = holds.length === 1 && holds[0] === lastElement;

      paintedEarly.push(...(held ? [] : [`${path}: holds for ${JSON.stringify(holds)}, ends with ${lastElement}`]));
    });
  }

  expect(paintedEarly).toEqual([]);
});

// A font the response preloads holds Chromium's first paint until it arrives, for 100 ms at most, so a page is
// first seen in its own fonts. Without the preload a phone was painted in the fallback faces and moved when the
// fonts came: PageSpeed Insights read a layout shift of 0.136 on `/services`, on every run.
// See `docs/lessons/tooling/a-preloaded-font-held-the-phones-first-frame.md`.
test('every sitemap route preloads its two fonts', async ({ page, request }) => {
  const paths = await sitemapPaths(request);
  const unheld: string[] = [];

  expect(paths.length).toBeGreaterThan(0);

  test.setTimeout(paths.length * ROUTE_BUDGET_MS);

  for (const path of paths) {
    await test.step(path, async () => {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      const preloads = (response?.headers().link ?? '').split(',').filter((link) => /\bas="?font\b/.test(link));

      unheld.push(...(preloads.length === 2 ? [] : [`${path}: preloads ${preloads.length}`]));
    });
  }

  expect(unheld).toEqual([]);
});

import { expect, type Page, test } from '@playwright/test';

import { sitemapPaths } from './sitemap';

/**
 * A laptop's first screen. 1280 × 720 is about what a 1536 × 864 display, the
 * commonest laptop size, leaves a page under the browser's own bars.
 */
const LAPTOP = { width: 1280, height: 720 };

/** How much of the first content has to show: the height of a section heading. */
const SHOWING_PX = 48;

/**
 * The home page is the one exception (owner, 2026-11-15): its hero is the
 * boards' landing design, and the headline, the lede, both buttons and the
 * phone are its first screen on purpose.
 */
const LANDING = '/';

/** What a route may take: the budget a test of its own would get. */
const ROUTE_BUDGET_MS = 30_000;

/**
 * Where the page's content starts: the top of the first heading, paragraph,
 * list item, image or form label after the band that holds the h1. The band's
 * own text and phone are the page's title, not its content.
 */
const contentTop = (page: Page): Promise<number | null> =>
  page.evaluate(async () => {
    await document.fonts.ready;

    const heading = document.querySelector('main h1');
    const band = heading?.closest('section, header') ?? heading;
    const candidates = [...document.querySelectorAll('main :is(h2, h3, p, li, img, label, th)')];
    const first = candidates.find((element) => {
      const { width, height } = element.getBoundingClientRect();
      const afterBand =
        band !== null &&
        band !== undefined &&
        !band.contains(element) &&
        Boolean(band.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);

      // A screen-reader-only element is one pixel square.
      return afterBand && width > 1 && height > 1;
    });

    return first ? Math.round(first.getBoundingClientRect().top) : null;
  });

test.use({ viewport: LAPTOP });

test('every page but the landing page starts its content above the fold on a laptop', async ({ page, request }) => {
  const paths = (await sitemapPaths(request)).filter((path) => path !== LANDING);
  const belowTheFold: string[] = [];

  expect(paths.length).toBeGreaterThan(0);

  // One test walks every route, so its budget grows with the list.
  test.setTimeout(paths.length * ROUTE_BUDGET_MS);

  for (const path of paths) {
    await test.step(path, async () => {
      await page.goto(path);
      const top = await contentTop(page);

      if (top === null || top + SHOWING_PX > LAPTOP.height) {
        belowTheFold.push(`${path}: content starts at ${top ?? 'nowhere'}px`);
      }
    });
  }

  expect(belowTheFold).toEqual([]);
});

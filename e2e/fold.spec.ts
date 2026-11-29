/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, type Page, test } from '@playwright/test';

import { sitemapPaths } from './sitemap';

/**
 * The first screens the fold is held on. 1280 × 720 is about what a
 * 1536 × 864 display, the commonest laptop size, leaves a page under the
 * browser's own bars. 768 × 1024 is the narrowest tablet held upright, where
 * the header takes two rows and the Call / Get-audit bar covers the foot of
 * the screen.
 */
const SCREENS = [
  { name: 'a laptop', viewport: { width: 1280, height: 720 } },
  { name: 'a tablet held upright', viewport: { width: 768, height: 1024 } },
];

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

interface FirstScreen {
  /** The top of the first content after the band that holds the h1, or null when there is none. */
  contentTop: number | null;
  /** Where the first screen ends: the viewport's foot, or the top of the action bar fixed over it. */
  fold: number;
}

/**
 * Where the page's content starts and where the first screen ends. The
 * content is the first heading, paragraph, list item, image or form label
 * after the band that holds the h1: the band's own text and phone are the
 * page's title, not its content.
 */
const firstScreen = (page: Page): Promise<FirstScreen> =>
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
    // Hidden from lg up, when its box has no height.
    const actionBar = document.querySelector('nav[aria-label="Quick actions"]')?.getBoundingClientRect().height ?? 0;

    return {
      contentTop: first ? Math.round(first.getBoundingClientRect().top) : null,
      fold: Math.round(globalThis.innerHeight - actionBar),
    };
  });

for (const { name, viewport } of SCREENS) {
  test.describe(`on ${name}`, () => {
    test.use({ viewport });

    test('every page but the landing page starts its content above the fold', async ({ page, request }) => {
      const paths = (await sitemapPaths(request)).filter((path) => path !== LANDING);
      const belowTheFold: string[] = [];

      expect(paths.length).toBeGreaterThan(0);

      // One test walks every route, so its budget grows with the list.
      test.setTimeout(paths.length * ROUTE_BUDGET_MS);

      for (const path of paths) {
        await test.step(path, async () => {
          await page.goto(path);
          const { contentTop, fold } = await firstScreen(page);

          if (contentTop === null || contentTop + SHOWING_PX > fold) {
            belowTheFold.push(`${path}: content starts at ${contentTop ?? 'nowhere'}px, the fold is at ${fold}px`);
          }
        });
      }

      expect(belowTheFold).toEqual([]);
    });
  });
}

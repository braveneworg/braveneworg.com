/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, type Locator, type Page, test } from '@playwright/test';

/** The phone screenshot in the home page's hero: the one image in the band that holds the h1. */
const screenshot = (page: Page): Locator =>
  page
    .locator('section', { has: page.getByRole('heading', { level: 1 }) })
    .first()
    .locator('img');

/** The width of the file the browser chose from the optimiser's `srcset`, once it has chosen one. */
const fetchedWidth = async (image: Locator): Promise<number> => {
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.currentSrc)).not.toBe('');

  return Number(new URL(await image.evaluate((element: HTMLImageElement) => element.currentSrc)).searchParams.get('w'));
};

// The screenshot is eager, so it is fetched whether or not its column shows.
// Below md the column is hidden, and a phone downloaded all 30 KB of it ahead
// of the page's own text and styles.
test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the home hero fetches the smallest file there is for the screenshot it does not show', async ({ page }) => {
    await page.goto('/');

    expect({
      shown: await screenshot(page).isVisible(),
      width: await fetchedWidth(screenshot(page)),
    }).toEqual({ shown: false, width: 32 });
  });
});

test.describe('on a laptop', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('the home hero fetches a screenshot wide enough for its 280px frame', async ({ page }) => {
    await page.goto('/');

    expect({
      shown: await screenshot(page).isVisible(),
      wideEnough: (await fetchedWidth(screenshot(page))) >= 280,
    }).toEqual({ shown: true, wideEnough: true });
  });
});

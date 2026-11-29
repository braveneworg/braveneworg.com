/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, type Page, test } from '@playwright/test';

import { sitemapPaths } from './sitemap';

/** WCAG 2.2 AA for text under 24px. */
const MINIMUM = 4.5;

/** What a route may take: the budget a test of its own would get. */
const ROUTE_BUDGET_MS = 30_000;

/** The narrowest board, where the glow sits behind the text, and the laptop the fold check uses. */
const SCREENS = [
  { name: 'a phone', viewport: { width: 390, height: 844 } },
  { name: 'a laptop', viewport: { width: 1280, height: 720 } },
];

type Rgb = [number, number, number];

const channel = (value: number): number => {
  const share = value / 255;

  return share <= 0.039_28 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
};

const luminance = ([red, green, blue]: Rgb): number =>
  0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);

/** The WCAG contrast ratio of two colours. */
const contrast = (one: Rgb, other: Rgb): number => {
  const [lighter = 0, darker = 0] = [luminance(one), luminance(other)].toSorted((a, b) => b - a);

  return (lighter + 0.05) / (darker + 0.05);
};

const rgbOf = (colour: string): Rgb => {
  const [red = 0, green = 0, blue = 0] = (colour.match(/[\d.]+/g) ?? []).map(Number);

  return [red, green, blue];
};

/**
 * The lightest pixel of a PNG, read on a blank page of its own: the site's
 * content security policy has no say there, so the image may come from a
 * `data:` address.
 */
const lightestPixel = (reader: Page, png: Buffer): Promise<Rgb> =>
  reader.evaluate(async (base64): Promise<Rgb> => {
    const image = new Image();

    image.src = `data:image/png;base64,${base64}`;
    await image.decode();

    const canvas = document.createElement('canvas');

    canvas.width = image.width;
    canvas.height = image.height;

    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('no 2d canvas to read the screenshot with');
    }

    context.drawImage(image, 0, 0);

    const { data } = context.getImageData(0, 0, image.width, image.height);
    let lightest: Rgb = [0, 0, 0];

    for (let index = 0; index < data.length; index += 4) {
      const [red = 0, green = 0, blue = 0] = data.subarray(index, index + 3);
      const pixel: Rgb = [red, green, blue];

      if (pixel[0] + pixel[1] + pixel[2] > lightest[0] + lightest[1] + lightest[2]) {
        lightest = pixel;
      }
    }

    return lightest;
  }, png.toString('base64'));

/**
 * The hero's eyebrow is orange text on a navy band that is not flat navy:
 * the glow, the rings and the headline's spotlight are background images and
 * pseudo-elements, and they lighten the ground behind the text. axe reads a
 * colour, not a painted pixel, so it passes whatever is drawn there. This
 * measures the eyebrow's colour against the lightest pixel painted behind
 * it, with the text itself hidden, on every route that has one.
 */
for (const { name, viewport } of SCREENS) {
  test.describe(`on ${name}`, () => {
    test.use({ viewport });

    test('the hero eyebrow keeps 4.5:1 against what is painted behind it', async ({ page, context, request }) => {
      const paths = await sitemapPaths(request);
      const reader = await context.newPage();
      const failures: string[] = [];
      let measured = 0;

      expect(paths.length).toBeGreaterThan(0);

      // One test walks every route, so its budget grows with the list.
      test.setTimeout(paths.length * ROUTE_BUDGET_MS);

      for (const path of paths) {
        await test.step(path, async () => {
          await page.goto(path);

          const eyebrow = page.locator('[data-eyebrow]');

          if ((await eyebrow.count()) === 0) {
            return;
          }

          const colour = rgbOf(await eyebrow.evaluate((element) => getComputedStyle(element).color));

          // The ground alone: the text and its link painted out.
          await eyebrow.evaluate((element) => {
            for (const part of [element, ...element.querySelectorAll('*')]) {
              (part as HTMLElement).style.color = 'transparent';
            }
          });

          const ground = await lightestPixel(reader, await eyebrow.screenshot());
          const ratio = contrast(colour, ground);

          measured += 1;
          failures.push(...(ratio < MINIMUM ? [`${path}: ${ratio.toFixed(2)}:1 on rgb(${ground.join(', ')})`] : []));
        });
      }

      // The home page has an eyebrow: a walk that measured none looked in the wrong place.
      expect({ failures, met: measured > 0 }).toEqual({ failures: [], met: true });
    });
  });
}

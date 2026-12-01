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

/** Lighthouse's phone, the one PageSpeed Insights draws a page on. */
const PHONE = { width: 412, height: 823 };

/** The laptop the fold is checked on: past `md`, where the page's first paint waits for its fonts. */
const LAPTOP = { width: 1280, height: 720 };

interface FontLoad {
  /** Whether `<body>` had yet to open: a load begun before it holds the first paint, one begun after holds nothing. */
  beforeBody: boolean;
  /** How many of the page's font files were on their way once the load was asked for. */
  loading: number;
}

interface FontLoadLog {
  fontLoads?: FontLoad[];
}

interface FontWait {
  /** The most font files a load begun before `<body>` had on their way: what the first paint is held for. */
  held: number;
  /** The most font files any load had on their way. */
  started: number;
}

/**
 * Notes every load a script of the page asks `document.fonts` for, before any of the page's scripts has run.
 * Chromium holds the first paint for a font whose load a script began before `<body>` opened, and for no other.
 */
const noteFontLoads = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    const log: FontLoad[] = [];
    const load = document.fonts.load.bind(document.fonts);

    document.fonts.load = (font, text) => {
      const asked = load(font, text);

      log.push({
        beforeBody: document.body === null,
        loading: [...document.fonts].filter(({ status }) => status === 'loading').length,
      });

      return asked;
    };

    (globalThis as typeof globalThis & FontLoadLog).fontLoads = log;
  });
};

/** What `path`'s first paint waits for in fonts, and what the page starts, on the screen the page was given. */
const fontWait = async (page: Page, path: string): Promise<FontWait> => {
  await page.goto(path, { waitUntil: 'domcontentloaded' });

  const loads = await page.evaluate(() => (globalThis as typeof globalThis & FontLoadLog).fontLoads ?? []);

  return {
    held: Math.max(0, ...loads.filter(({ beforeBody }) => beforeBody).map(({ loading }) => loading)),
    started: Math.max(0, ...loads.map(({ loading }) => loading)),
  };
};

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

// A font the response preloads holds Chromium's first paint until it arrives, on every screen, for 100 ms at
// most. PageSpeed Insights' phone run gave this site's pages about that long after the document to draw a first
// frame, and drew one that missed it 1.1 or 2.2 s later: eleven of thirty runs, with the two fonts 38 to 181 ms
// away. See `docs/lessons/tooling/a-preloaded-font-held-the-phones-first-frame.md`.
test('no sitemap route has a font preloaded', async ({ page, request }) => {
  const paths = await sitemapPaths(request);
  const preloaded: string[] = [];
  let declared = 0;

  expect(paths.length).toBeGreaterThan(0);

  test.setTimeout(paths.length * ROUTE_BUDGET_MS);

  for (const path of paths) {
    await test.step(path, async () => {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      const inHeader = /\bas="?font\b/.test(response?.headers().link ?? '');
      const { inHead, faces } = await page.evaluate(() => ({
        inHead: document.querySelectorAll('link[rel="preload"][as="font"]').length,
        faces: document.fonts.size,
      }));

      declared += faces;
      preloaded.push(...(inHeader || inHead > 0 ? [path] : []));
    });
  }

  // The fonts are there to be preloaded: a page with none would pass this for nothing.
  expect({ preloaded, declaresFonts: declared > 0 }).toEqual({ preloaded: [], declaresFonts: true });
});

// On a phone the fallback faces set every line where the fonts will, so the page is painted at once and the
// fonts are asked for as the body opens (`StartFontLoads`), where a load holds no paint.
test('on a phone, no sitemap route holds its first paint for a font', async ({ page, request }) => {
  const paths = await sitemapPaths(request);
  const waits: string[] = [];

  expect(paths.length).toBeGreaterThan(0);

  test.setTimeout(paths.length * ROUTE_BUDGET_MS);
  await page.setViewportSize(PHONE);
  await noteFontLoads(page);

  for (const path of paths) {
    await test.step(path, async () => {
      const { held, started } = await fontWait(page, path);

      // Both fonts on their way, neither of them from the head.
      waits.push(...(held === 0 && started >= 2 ? [] : [`${path}: holds for ${held}, starts ${started}`]));
    });
  }

  expect(waits).toEqual([]);
});

// From `md` up a late font moves the page: the header's row by a few pixels, and on a town page a heading
// onto another line. The head starts both fonts before `<body>` opens there (`HoldPaintForFonts`), which
// holds the first paint for them as the preload did.
test('on a laptop, every sitemap route holds its first paint for both fonts', async ({ page, request }) => {
  const paths = await sitemapPaths(request);
  const unheld: string[] = [];

  expect(paths.length).toBeGreaterThan(0);

  test.setTimeout(paths.length * ROUTE_BUDGET_MS);
  await page.setViewportSize(LAPTOP);
  await noteFontLoads(page);

  for (const path of paths) {
    await test.step(path, async () => {
      const { held } = await fontWait(page, path);

      unheld.push(...(held >= 2 ? [] : [`${path}: holds for ${held}`]));
    });
  }

  expect(unheld).toEqual([]);
});

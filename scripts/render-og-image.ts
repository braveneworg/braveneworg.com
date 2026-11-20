/**
 * Renders the site's social card, `src/app/(frontend)/opengraph-image.png`,
 * from its source, `docs/design/og-image.html`: a screenshot in Playwright's
 * Chromium at the card's size, then cut to a 256-colour palette, which takes
 * the file from about 400 kB to about 160 kB with no banding in the glow.
 * `scripts/og-image.spec.ts` holds the result to its size and its weight.
 *
 *   pnpm og:image        # needs the network once: IBM Plex Sans comes from Google Fonts
 */
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { chromium } from '@playwright/test';
import sharp from 'sharp';

import { OG_SIZE } from '@/lib/seo/og-card';

const REPO_ROOT = join(import.meta.dirname, '..');
const SOURCE_URL = pathToFileURL(join(REPO_ROOT, 'docs', 'design', 'og-image.html')).href;
const OUTPUT_PATH = join(REPO_ROOT, 'src', 'app', '(frontend)', 'opengraph-image.png');

// A font that failed to load is replaced without a word, and the card would
// be drawn in the fallback. Each entry is asked for by name before the shot.
const FONTS = ['800 64px Manrope', '600 19px "IBM Plex Sans"', '400 25px "IBM Plex Sans"'];

const browser = await chromium.launch();

try {
  const page = await browser.newPage({ viewport: OG_SIZE, deviceScaleFactor: 1 });

  await page.goto(SOURCE_URL, { waitUntil: 'networkidle' });

  const missing = await page.evaluate(async (fonts) => {
    await document.fonts.ready;

    return fonts.filter((font) => !document.fonts.check(font));
  }, FONTS);

  if (missing.length > 0) {
    throw new Error(`The card's fonts did not load: ${missing.join(', ')}`);
  }

  const { size } = await sharp(await page.screenshot({ type: 'png' }))
    .png({ palette: true, quality: 100, colours: 256, dither: 1, effort: 10 })
    .toFile(OUTPUT_PATH);

  console.info(`Wrote ${OUTPUT_PATH} (${Math.round(size / 1024)} kB)`);
} finally {
  await browser.close();
}

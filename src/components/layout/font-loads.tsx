/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * The screens whose first paint waits for the fonts: Tailwind's `md` and up, where the phone layout ends.
 * Below it the fallback faces `next/font` makes put every line where the fonts will; from it up a late font
 * moves the header's row and can wrap a heading onto another line.
 */
const WIDE_SCREEN = '(min-width: 48rem)';

const LESS_THAN = /</g;

interface FontLoadsProps {
  /** Each font's `font-family` value as `next/font` gives it (`style.fontFamily`): the font, then its fallback. */
  families: string[];
  /** The request's CSP nonce. */
  nonce?: string;
}

/**
 * The script that asks the browser for a face of each family. `<` is written as `<`, which the script
 * reads back as `<` but which can never close the script element.
 */
const loadFamilies = (families: string[]): string =>
  families
    .map((family) => `document.fonts.load(${JSON.stringify(`1em ${family}`)})`)
    .join(';')
    .replace(LESS_THAN, '\\u003c');

/**
 * Holds the first paint for the fonts on a screen from `md` up, and on no other.
 *
 * The fonts are not preloaded (`preload: false` in the frontend layout). A preload in the response holds
 * Chromium's first paint on every screen until the font arrives, for 100 ms at most, and PageSpeed Insights'
 * phone run draws a page that is not ready about that long after its document a second or two later
 * (`docs/lessons/tooling/a-preloaded-font-held-the-phones-first-frame.md`). A load a script begins before
 * `<body>` opens holds the paint the same way, and a script can ask the screen first. So this goes in the
 * `<head>`: anywhere in the body it would hold nothing. A browser that does not hold a paint for a font
 * starts the fonts here and paints as it did before.
 */
export const HoldPaintForFonts = ({ families, nonce }: FontLoadsProps) => (
  <script
    nonce={nonce}
    dangerouslySetInnerHTML={{
      __html: `if(matchMedia(${JSON.stringify(WIDE_SCREEN)}).matches){${loadFamilies(families)}}`,
    }}
  />
);

/**
 * Asks for the fonts as the body opens, where a load holds no paint. Without it a font that is not preloaded
 * is asked for only when the first layout meets text set in it: a phone would show its fallback face for
 * longer on a first visit, and for a frame on every later one, when the font is in the cache and could have
 * been read while the page was still being parsed. It goes first in `<body>`.
 */
export const StartFontLoads = ({ families, nonce }: FontLoadsProps) => (
  <script nonce={nonce} dangerouslySetInnerHTML={{ __html: loadFamilies(families) }} />
);

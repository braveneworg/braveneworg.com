import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { ImageResponse } from 'next/og';

import { OG_SIZE, OgCard } from './og-card';

// Self-hosted Manrope 800 (SIL OFL, `assets/fonts/Manrope-OFL.txt`): the card
// is drawn at build or request time with no request to a font service.
const manrope = readFile(join(process.cwd(), 'assets/fonts/manrope-latin-800-normal.woff'));

/** A 1200×630 social card for an `opengraph-image` route. */
export const renderOgImage = async (eyebrow: string, title: string): Promise<ImageResponse> =>
  new ImageResponse(<OgCard eyebrow={eyebrow} title={title} />, {
    ...OG_SIZE,
    fonts: [{ name: 'Manrope', data: await manrope, weight: 800, style: 'normal' }],
  });

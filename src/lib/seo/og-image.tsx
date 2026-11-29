/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { ImageResponse } from 'next/og';

import { OG_SIZE, OgCard } from './og-card';

// Self-hosted Manrope 800 (SIL OFL, `assets/fonts/Manrope-OFL.txt`): the card
// is drawn at build or request time with no request to a font service.
// `next.config.ts` ships the folder with every server function.
const MANROPE_PATH = join(process.cwd(), 'assets/fonts/manrope-latin-800-normal.woff');

let manrope: Promise<Buffer> | undefined;

/**
 * The font bytes, read on the first card and shared by every card after it.
 * The read starts inside a request, never at module load: a module-level
 * promise that rejected was an unhandled rejection, which exited the Node
 * process and answered unrelated requests with 503. A failed read is dropped
 * so the next card tries again instead of failing forever.
 */
const loadManrope = (): Promise<Buffer> => {
  manrope ??= readFile(MANROPE_PATH).catch((error: unknown) => {
    manrope = undefined;
    throw error;
  });

  return manrope;
};

/** A 1200×630 social card for an `opengraph-image` route. */
export const renderOgImage = async (eyebrow: string, title: string): Promise<ImageResponse> =>
  new ImageResponse(<OgCard eyebrow={eyebrow} title={title} />, {
    ...OG_SIZE,
    fonts: [{ name: 'Manrope', data: await loadManrope(), weight: 800, style: 'normal' }],
  });

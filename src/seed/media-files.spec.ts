/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { statSync } from 'node:fs';
import path from 'node:path';

import sharp from 'sharp';

import { mediaFilePath } from './media-files';

const NCPS_PHONE = 'ncpsweb-phone-2026-11-30.png';
const NCPS_DESKTOP = 'ncpsweb-desktop-2026-11-30.webp';
const MKELLEY33_PHONE = 'mkelley33-2026-11-30-phone.webp';
const MKELLEY33_DESKTOP = 'mkelley33-2026-11-30-desktop.webp';

describe('mediaFilePath', () => {
  it('resolves a seeded file by name inside src/seed/media', () => {
    expect(mediaFilePath(NCPS_PHONE)).toBe(path.join(import.meta.dirname, 'media', NCPS_PHONE));
  });
});

// The phone frame is one wide by two tall and keeps the top of whatever it
// is given. A full-page capture (1170 × 13212) went through the optimiser
// whole: 143 KB on a phone for a frame that shows its first 2340 rows.
describe('a phone screenshot', () => {
  const PHONE_SCREENSHOTS = [NCPS_PHONE, 'fakefourrecords-mobile-1.webp', MKELLEY33_PHONE];

  it.each(PHONE_SCREENSHOTS)('%s is the shape of the frame: 1170 × 2340', async (filename) => {
    const { width, height } = await sharp(mediaFilePath(filename)).metadata();

    expect([width, height]).toEqual([1170, 2340]);
  });
});

// The browser window's slot is sixteen wide by ten tall (`BrowserFrame`) and
// keeps the top of whatever it is given, so a taller capture ships rows the
// window never shows.
describe('a desktop screenshot', () => {
  const DESKTOP_SCREENSHOTS = [NCPS_DESKTOP, MKELLEY33_DESKTOP, 'fakefourrecords-desktop-2.webp'];

  it.each(DESKTOP_SCREENSHOTS)('%s is the shape of the window: 1440 × 900', async (filename) => {
    const { width, height } = await sharp(mediaFilePath(filename)).metadata();

    expect([width, height]).toEqual([1440, 900]);
  });
});

// The captures of ncpsweb.com and mkelley33.com taken for the seed
// (2026-11-30) are encoded for the size they are: the ncpsweb.com captures
// they replaced were 100 KB and 72 KB, and a new one that weighs more than
// that was saved with the wrong settings. The ncpsweb.com phone one is a PNG
// because Payload stores a PNG as it is and re-encodes a WebP (`media.ts`).
describe('the captures taken for the seed', () => {
  const MAX_BYTES = 100 * 1024;
  const MEDIA = path.join(import.meta.dirname, 'media');

  it('weigh no more than 100 KB each', () => {
    const weights = [
      { file: NCPS_PHONE, bytes: statSync(path.join(MEDIA, NCPS_PHONE)).size },
      { file: NCPS_DESKTOP, bytes: statSync(path.join(MEDIA, NCPS_DESKTOP)).size },
      { file: MKELLEY33_PHONE, bytes: statSync(path.join(MEDIA, MKELLEY33_PHONE)).size },
      { file: MKELLEY33_DESKTOP, bytes: statSync(path.join(MEDIA, MKELLEY33_DESKTOP)).size },
    ];

    expect(weights.filter(({ bytes }) => bytes > MAX_BYTES)).toEqual([]);
  });
});

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import path from 'node:path';

import sharp from 'sharp';

import { mediaFilePath } from './media-files';

describe('mediaFilePath', () => {
  it('resolves a seeded file by name inside src/seed/media', () => {
    expect(mediaFilePath('ncpsweb-phone-1.webp')).toBe(path.join(import.meta.dirname, 'media', 'ncpsweb-phone-1.webp'));
  });
});

// The phone frame is one wide by two tall and keeps the top of whatever it
// is given. A full-page capture (1170 × 13212) went through the optimiser
// whole: 143 KB on a phone for a frame that shows its first 2340 rows.
describe('a phone screenshot', () => {
  const PHONE_SCREENSHOTS = ['ncpsweb-phone-1.webp', 'fakefourrecords-mobile-1.webp', 'mkelley33-phone.png'];

  it.each(PHONE_SCREENSHOTS)('%s is the shape of the frame: 1170 × 2340', async (filename) => {
    const { width, height } = await sharp(mediaFilePath(filename)).metadata();

    expect([width, height]).toEqual([1170, 2340]);
  });
});

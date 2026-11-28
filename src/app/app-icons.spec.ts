/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Next turns these files into <link rel="icon"> and <link rel="apple-touch-icon">
// tags (node_modules/next/dist/docs/…/01-metadata/app-icons.md). They used to
// be create-next-app's triangle; the site's icon is the header mark,
// public/imgs/bno.svg. icon.svg is a copy of it: the rasters are rendered
// from it with sharp, and the 16 and 32 px entries drop the rings and
// enlarge the shield, which otherwise blur into one blob.
const favicon = readFileSync(join(import.meta.dirname, 'favicon.ico'));
const iconSvg = readFileSync(join(import.meta.dirname, 'icon.svg'), 'utf-8');
const appleIcon = readFileSync(join(import.meta.dirname, 'apple-icon.png'));

// ICONDIR: reserved u16, type u16 (1 = icon), count u16; then 16-byte entries
// whose first two bytes are width and height, with 0 standing for 256.
const icoSizes = (file: Buffer): number[] => {
  expect(file.readUInt16LE(0)).toBe(0);
  expect(file.readUInt16LE(2)).toBe(1);

  return Array.from({ length: file.readUInt16LE(4) }, (_, index) => {
    const entry = 6 + index * 16;
    const width = file.readUInt8(entry) || 256;
    const height = file.readUInt8(entry + 1) || 256;

    expect(width).toBe(height);

    return width;
  });
};

// PNG: an 8-byte signature, then the IHDR chunk with width and height as u32.
const pngSize = (file: Buffer): { width: number; height: number } => {
  expect(file.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  expect(file.subarray(12, 16).toString('ascii')).toBe('IHDR');

  return { width: file.readUInt32BE(16), height: file.readUInt32BE(20) };
};

describe('app icons', () => {
  it('ships favicon.ico at 16, 32 and 48 px', () => {
    expect(icoSizes(favicon)).toEqual([16, 32, 48]);
  });

  it('ships a square vector icon for browsers that take one', () => {
    expect(iconSvg).toMatch(/^<svg /);
    expect(iconSvg).toMatch(/viewBox="0 0 (\d+) \1"/);
  });

  // The icon is the header mark (public/imgs/bno.svg): the ink disc and the
  // gradient shield, so the tab matches the header.
  it('draws the icon on the header ink', () => {
    expect(iconSvg).toContain('fill="#0b2545"');
  });

  it('gives the icon the gradient shield', () => {
    expect(iconSvg).toContain('<linearGradient');
  });

  it('ships a 180 px apple touch icon', () => {
    expect(pngSize(appleIcon)).toEqual({ width: 180, height: 180 });
  });
});

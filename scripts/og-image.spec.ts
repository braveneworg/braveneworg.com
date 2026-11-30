/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { OG_SIZE } from '@/lib/seo/og-card';

/**
 * `src/app/(frontend)/opengraph-image.png` is the site's social card: a
 * 1200×630 screenshot of the home page, framed as the owner's own capture
 * was (`docs/design/blueprint-boards.md`, "The social card"). Next reads the
 * file by its name and writes the `og:image` tags of the root layout's segment from it;
 * the alt text comes from the `.alt.txt` beside it. A page that states its
 * own `openGraph` carries the card on with `parentCard`
 * (`src/lib/seo/metadata.ts`).
 */
const SEGMENT = join(import.meta.dirname, '..', 'src', 'app', '(frontend)');
const CARD_PATH = join(SEGMENT, 'opengraph-image.png');
const ALT_PATH = join(SEGMENT, 'opengraph-image.alt.txt');

// Every PNG opens with these eight bytes, then the IHDR chunk: a length and
// a type (8 bytes), then the width and the height as big-endian 32-bit integers.
const PNG_SIGNATURE = '89504e470d0a1a0a';
const WIDTH_OFFSET = 16;
const HEIGHT_OFFSET = 20;

// Some messaging apps drop a preview image much over 300 kB rather than show it.
const MAX_BYTES = 300 * 1024;

const card = readFileSync(CARD_PATH);

describe('the site social card', () => {
  it('is a PNG', () => {
    expect(card.subarray(0, 8).toString('hex')).toBe(PNG_SIGNATURE);
  });

  // The size every generated card has, so a crawler meets one size on the whole site.
  it('is 1200 by 630', () => {
    expect({ width: card.readUInt32BE(WIDTH_OFFSET), height: card.readUInt32BE(HEIGHT_OFFSET) }).toEqual(OG_SIZE);
  });

  it('is small enough for every app to show', () => {
    expect(card.byteLength).toBeLessThanOrEqual(MAX_BYTES);
  });

  // Next writes the file whole into `og:image:alt`, a closing newline included.
  it('says in its alt text what the card shows, and nothing after it', () => {
    expect(readFileSync(ALT_PATH, 'utf-8')).toBe(
      'Brave New Org, LLC: websites that bring Triangle service businesses more calls'
    );
  });

  // A generated card in the same segment would be a second answer to the same question.
  it('is the only card the segment declares', () => {
    expect(existsSync(join(SEGMENT, 'opengraph-image.tsx'))).toBe(false);
  });
});

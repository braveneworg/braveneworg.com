/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { readdirSync } from 'node:fs';
import path from 'node:path';

import { mediaSeeds } from './media';

describe('media seeds', () => {
  // Every seeded file ships, and nothing ships that the seed does not name.
  it('name exactly the files in src/seed/media', () => {
    expect(readdirSync(path.join(import.meta.dirname, 'media')).sort()).toEqual(
      mediaSeeds.map(({ filename }) => filename).sort()
    );
  });
});

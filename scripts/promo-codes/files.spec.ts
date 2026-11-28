/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { readPromoCodeFiles } from './files';

describe('readPromoCodeFiles', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'promo-code-files-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  // No folder is named in CI's unit tests, on a new clone, or by an owner who seeds no code.
  it.each([undefined, ''])('reads nothing when no folder is named (%j)', async (unset) => {
    expect(await readPromoCodeFiles(unset)).toEqual([]);
  });

  it('reads every Markdown file in the folder, by name', async () => {
    writeFileSync(path.join(dir, 'tiered.md'), '`EAKWTMC`');
    writeFileSync(path.join(dir, 'flat.md'), '`FFKWTMC`');

    expect(await readPromoCodeFiles(dir)).toEqual([
      { file: 'flat.md', text: '`FFKWTMC`' },
      { file: 'tiered.md', text: '`EAKWTMC`' },
    ]);
  });

  it('leaves every other file alone', async () => {
    writeFileSync(path.join(dir, 'flat.md'), '`FFKWTMC`');
    writeFileSync(path.join(dir, 'notes.txt'), '`THKWTMC`');

    expect((await readPromoCodeFiles(dir)).map(({ file }) => file)).toEqual(['flat.md']);
  });

  // A folder that is named and missing is a mistake in the path: a seed that
  // quietly made no code would look like one that had none to make.
  it('fails on a folder that is not there', async () => {
    await expect(readPromoCodeFiles(path.join(dir, 'missing'))).rejects.toThrow(/ENOENT/);
  });
});

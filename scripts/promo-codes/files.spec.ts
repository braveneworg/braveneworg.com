/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { nextListVersion, readEveryPromoCodeFile, readPromoCodeFiles, writePromoCodeFiles } from './files';

describe('the promo code lists of a folder', () => {
  let dir: string;

  // The real path: the temporary folder is behind a link on macOS, and what was written is named by where it is.
  beforeEach(() => {
    dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'promo-code-files-')));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  const namesOf = (files: readonly { file: string }[]): string[] => files.map(({ file }) => file);

  describe('readPromoCodeFiles', () => {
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

      expect(namesOf(await readPromoCodeFiles(dir))).toEqual(['flat.md']);
    });

    // A folder that is named and missing is a mistake in the path: a seed that
    // quietly made no code would look like one that had none to make.
    it('fails on a folder that is not there', async () => {
      await expect(readPromoCodeFiles(path.join(dir, 'missing'))).rejects.toThrow(/ENOENT/);
    });

    // Owner, 2026-11-30: once the lists drawn from the new shapes are there,
    // the seed reads those instead of the lists they replace.
    it('reads only the lists of the newest version in the folder', async () => {
      writeFileSync(path.join(dir, 'flat.md'), '`FFKWTMC`');
      writeFileSync(path.join(dir, 'tiered.md'), '`EAKWTMC`');
      writeFileSync(path.join(dir, 'flat-v2.md'), '`THKWTMC`');
      writeFileSync(path.join(dir, 'tiered-v2.md'), '`TWKWTMC`');

      expect(await readPromoCodeFiles(dir)).toEqual([
        { file: 'flat-v2.md', text: '`THKWTMC`' },
        { file: 'tiered-v2.md', text: '`TWKWTMC`' },
      ]);
    });

    // The newest version is the folder's, not each list's: a list nothing
    // replaced holds codes of the shapes that were replaced.
    it('leaves an older list unread even when no newer list has its name', async () => {
      writeFileSync(path.join(dir, 'flat.md'), '`FFKWTMC`');
      writeFileSync(path.join(dir, 'tiered.md'), '`EAKWTMC`');
      writeFileSync(path.join(dir, 'flat-v2.md'), '`THKWTMC`');

      expect(namesOf(await readPromoCodeFiles(dir))).toEqual(['flat-v2.md']);
    });

    it('counts versions as numbers, so the tenth follows the ninth', async () => {
      writeFileSync(path.join(dir, 'flat-v9.md'), '`FFKWTMC`');
      writeFileSync(path.join(dir, 'flat-v10.md'), '`THKWTMC`');

      expect(namesOf(await readPromoCodeFiles(dir))).toEqual(['flat-v10.md']);
    });

    it('reads a name that only looks versioned as a first version', async () => {
      writeFileSync(path.join(dir, 'flat-v2-notes.md'), '`FFKWTMC`');
      writeFileSync(path.join(dir, 'flat.md'), '`THKWTMC`');

      expect(namesOf(await readPromoCodeFiles(dir))).toEqual(['flat-v2-notes.md', 'flat.md']);
    });
  });

  // What a new list must not repeat: every list, whatever its version.
  describe('readEveryPromoCodeFile', () => {
    it('reads the lists of every version', async () => {
      writeFileSync(path.join(dir, 'flat.md'), '`FFKWTMC`');
      writeFileSync(path.join(dir, 'flat-v2.md'), '`THKWTMC`');

      expect(namesOf(await readEveryPromoCodeFile(dir))).toEqual(['flat-v2.md', 'flat.md']);
    });

    it.each([undefined, ''])('reads nothing when no folder is named (%j)', async (unset) => {
      expect(await readEveryPromoCodeFile(unset)).toEqual([]);
    });
  });

  describe('nextListVersion', () => {
    it.each([
      [[], 1],
      [['flat.md'], 2],
      [['flat.md', 'tiered.md'], 2],
      [['flat.md', 'flat-v2.md'], 3],
      [['flat-v9.md', 'flat-v10.md'], 11],
    ])('follows the newest version in %j with %i', (names, version) => {
      expect(nextListVersion(names.map((file) => ({ file })))).toBe(version);
    });
  });

  describe('writePromoCodeFiles', () => {
    /** A made-up checkout beside the folder, so "outside the repository" is true of `dir`. */
    let repositoryRoot: string;

    beforeEach(() => {
      repositoryRoot = mkdtempSync(path.join(tmpdir(), 'promo-code-repository-'));
    });

    afterEach(() => {
      rmSync(repositoryRoot, { recursive: true, force: true });
    });

    const LISTS = [
      { name: 'promo-codes-flat', text: '`FFKWTMC`\n' },
      { name: 'promo-codes-tiered', text: '`EAKWTMC`\n' },
    ];

    it('writes each list under its name and the version, and says where', async () => {
      const written = await writePromoCodeFiles({ dir, repositoryRoot, version: 2, lists: LISTS });

      expect({
        written,
        flat: readFileSync(path.join(dir, 'promo-codes-flat-v2.md'), 'utf8'),
        tiered: readFileSync(path.join(dir, 'promo-codes-tiered-v2.md'), 'utf8'),
      }).toEqual({
        written: [path.join(dir, 'promo-codes-flat-v2.md'), path.join(dir, 'promo-codes-tiered-v2.md')],
        flat: '`FFKWTMC`\n',
        tiered: '`EAKWTMC`\n',
      });
    });

    it('writes lists the seed then reads in place of the older ones', async () => {
      writeFileSync(path.join(dir, 'promo-codes-flat.md'), '`THKWTMC`');
      await writePromoCodeFiles({ dir, repositoryRoot, version: 2, lists: LISTS });

      expect(namesOf(await readPromoCodeFiles(dir))).toEqual(['promo-codes-flat-v2.md', 'promo-codes-tiered-v2.md']);
    });

    // A list already written may hold codes that were handed out.
    it('never writes over a list that is there, and writes none of the batch', async () => {
      writeFileSync(path.join(dir, 'promo-codes-tiered-v2.md'), 'kept');

      await expect(writePromoCodeFiles({ dir, repositoryRoot, version: 2, lists: LISTS })).rejects.toThrow(
        'promo-codes-tiered-v2.md is already there'
      );
      expect({
        names: readdirSync(dir),
        tiered: readFileSync(path.join(dir, 'promo-codes-tiered-v2.md'), 'utf8'),
      }).toEqual({ names: ['promo-codes-tiered-v2.md'], tiered: 'kept' });
    });

    it.each([undefined, ''])('refuses when no folder is named (%j)', async (unset) => {
      await expect(writePromoCodeFiles({ dir: unset, repositoryRoot, version: 2, lists: LISTS })).rejects.toThrow(
        'PROMO_CODES_DIR names no folder'
      );
    });

    // A code that works is a secret, and the repository is public.
    it.each(['', 'e2e/promo-codes'])('refuses a folder inside the repository (%j)', async (inside) => {
      const target = path.join(repositoryRoot, inside);
      mkdirSync(target, { recursive: true });

      await expect(writePromoCodeFiles({ dir: target, repositoryRoot, version: 2, lists: LISTS })).rejects.toThrow(
        'PROMO_CODES_DIR is inside this repository'
      );
      expect(readdirSync(target)).toEqual([]);
    });

    it('fails on a folder that is not there', async () => {
      await expect(
        writePromoCodeFiles({ dir: path.join(dir, 'missing'), repositoryRoot, version: 2, lists: LISTS })
      ).rejects.toThrow(/ENOENT/);
    });
  });
});

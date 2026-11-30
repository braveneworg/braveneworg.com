/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * The folder the owner keeps their promo code lists in (`PROMO_CODES_DIR`):
 * which of its files the seed reads, and how `pnpm generate:promo-codes`
 * adds to it.
 *
 * A list has a version, written at the end of its name: `flat-v2.md` is a
 * second version, and a name with no such ending a first. A version is one
 * drawing of codes from the shapes of its day, so the seed reads the lists
 * of the folder's newest version and leaves the older ones unread: their
 * codes have shapes that were replaced.
 *
 * Imports nothing through `@/`, so `scripts/script-import-safety.spec.ts`
 * can load it from anywhere.
 */
import { readdir, readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';

/** One Markdown file of the folder: its name and its text. The seed's `PromoCodeList`. */
export interface PromoCodeFile {
  file: string;
  text: string;
}

/** A list still to be written: its name without version or extension, and its text. */
export interface NewPromoCodeList {
  name: string;
  text: string;
}

const MARKDOWN = '.md';

/** `flat-v2.md`: the version a list's name ends on. */
const VERSIONED = /-v(\d+)\.md$/;

const FIRST_VERSION = 1;

const NO_FOLDER = 'PROMO_CODES_DIR names no folder: set it to the folder that holds the promo code lists';

const INSIDE_REPOSITORY =
  'PROMO_CODES_DIR is inside this repository, which is public: a code that works is a secret, so name a folder outside it';

const versionOf = ({ file }: Pick<PromoCodeFile, 'file'>): number => {
  const [, version] = VERSIONED.exec(file) ?? [];

  return version === undefined ? FIRST_VERSION : Number(version);
};

/** The newest version among the lists, or none for a folder that has no list yet. */
const newestVersion = (files: readonly Pick<PromoCodeFile, 'file'>[]): number =>
  Math.max(FIRST_VERSION - 1, ...files.map(versionOf));

/** The version a new drawing takes: the one after the folder's newest. */
export const nextListVersion = (files: readonly Pick<PromoCodeFile, 'file'>[]): number => newestVersion(files) + 1;

/**
 * Every Markdown file in the folder, by name, whatever its version: what a
 * new drawing must not repeat. No folder named: no file. A folder that is
 * named and not there fails, since a seed that quietly made no code would
 * look like one that had none to make.
 */
export const readEveryPromoCodeFile = async (dir: string | undefined): Promise<PromoCodeFile[]> => {
  if (!dir) {
    return [];
  }

  const names = (await readdir(dir)).filter((name) => name.endsWith(MARKDOWN)).toSorted();

  return Promise.all(names.map(async (file) => ({ file, text: await readFile(path.join(dir, file), 'utf8') })));
};

/**
 * The lists the seed reads: those of the folder's newest version. In a
 * folder whose lists carry no version that is all of them.
 */
export const readPromoCodeFiles = async (dir: string | undefined): Promise<PromoCodeFile[]> => {
  const files = await readEveryPromoCodeFile(dir);
  const newest = newestVersion(files);

  return files.filter((file) => versionOf(file) === newest);
};

const isInside = (parent: string, child: string): boolean => {
  const relative = path.relative(parent, child);

  return !relative.startsWith('..') && !path.isAbsolute(relative);
};

interface WritePromoCodeFiles {
  /** `PROMO_CODES_DIR`: the owner's folder. */
  dir: string | undefined;
  /** The checkout the script runs in, where no list may be written. */
  repositoryRoot: string;
  version: number;
  lists: readonly NewPromoCodeList[];
}

/**
 * Writes each list into the folder as `<name>-v<version>.md` and answers
 * with the paths written. Never into the repository, which is public, and
 * never over a list that is there, since its codes may have been handed
 * out: one name taken and nothing of the batch is written.
 */
export const writePromoCodeFiles = async ({
  dir,
  repositoryRoot,
  version,
  lists,
}: WritePromoCodeFiles): Promise<string[]> => {
  if (!dir) {
    throw new Error(NO_FOLDER);
  }

  const folder = await realpath(dir);

  if (isInside(await realpath(repositoryRoot), folder)) {
    throw new Error(INSIDE_REPOSITORY);
  }

  const present = new Set(await readdir(folder));
  const files = lists.map(({ name, text }) => ({ file: `${name}-v${version}${MARKDOWN}`, text }));
  const taken = files.find(({ file }) => present.has(file));

  if (taken) {
    throw new Error(`${taken.file} is already there, and a list is never written over`);
  }

  // `wx` as well: a file that appeared since the look above still stops the write.
  return Promise.all(
    files.map(async ({ file, text }) => {
      const target = path.join(folder, file);

      await writeFile(target, text, { flag: 'wx' });

      return target;
    })
  );
};

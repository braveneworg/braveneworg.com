/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

/** One Markdown file of the folder: its name and its text. The seed's `PromoCodeList`. */
export interface PromoCodeFile {
  file: string;
  text: string;
}

const MARKDOWN = '.md';

/**
 * Every Markdown file in the folder the owner keeps their code lists in
 * (`PROMO_CODES_DIR`), by name. No folder named: no file, and the seed makes
 * no code. A folder that is named and not there fails, since a seed that
 * quietly made no code would look like one that had none to make.
 *
 * Imports nothing through `@/`, so `scripts/script-import-safety.spec.ts`
 * can load it from anywhere.
 */
export const readPromoCodeFiles = async (dir: string | undefined): Promise<PromoCodeFile[]> => {
  if (!dir) {
    return [];
  }

  const names = (await readdir(dir)).filter((name) => name.endsWith(MARKDOWN)).toSorted();

  return Promise.all(names.map(async (file) => ({ file, text: await readFile(path.join(dir, file), 'utf8') })));
};

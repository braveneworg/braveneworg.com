/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Write the MPL 2.0 notice into every file that takes one and lacks it.
 *
 *     pnpm license:headers
 *
 * Which files take it, and in which comment, is `licenseCommentFor` in
 * `./license-header`; `scripts/license-header.spec.ts` fails on any file this
 * would change. A file that has the notice already is not touched.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { repositoryFiles, withLicenseHeader } from './license-header';

const root = path.join(import.meta.dirname, '..');

const written = repositoryFiles(root).filter((file) => {
  const target = path.join(root, file);
  const content = readFileSync(target, 'utf-8');
  const next = withLicenseHeader(file, content);

  if (next === content) {
    return false;
  }

  writeFileSync(target, next);

  return true;
});

console.info(written.length === 0 ? 'Every file has the notice.' : `Added the notice to ${written.length} files.`);

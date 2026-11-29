/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import path from 'node:path';

/**
 * The local path of a seeded file, for `payload.create({ filePath })`.
 *
 * Seed-only: `import.meta.dirname` is undefined inside a webpack bundle, so a
 * module the app imports (`media.ts`, through the styleguide's block examples)
 * must never touch it, and even here it is read when the seed asks for a
 * file, never at import time.
 */
export const mediaFilePath = (filename: string): string => path.join(import.meta.dirname, 'media', filename);

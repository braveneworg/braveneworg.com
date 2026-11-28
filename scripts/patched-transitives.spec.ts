/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { readFileSync } from 'node:fs';
import * as path from 'node:path';

/**
 * Transitive packages that have had advisories, each held at its first patched
 * version. A lockfile regenerated or downgraded back onto a vulnerable version
 * fails here.
 *
 * - `dompurify` and `happy-dom`: Payload's own ranges stop short of the fix
 *   (`monaco-editor`, the admin code editor, pins dompurify 3.4.15, and
 *   `@lexical/headless` asks for happy-dom ^20.9.0). The `overrides` in
 *   `pnpm-workspace.yaml` lift both.
 * - `mongoose`: `@payloadcms/db-mongodb` pins it exactly. 3.93.0 pinned
 *   8.24.1, and 3.94.1 pins 8.24.7, the fix for the sanitizeFilter and
 *   prototype advisories, so Payload's own upgrade lifts it.
 * - `glob` and `minimatch`: were pulled in by `react-email` and by eslint's
 *   `@eslint/config-array`. react-email 6.11.16 no longer uses glob at all,
 *   and config-array 0.23.6 asks for minimatch ^11.0.5.
 */
const LOCKFILE = path.join(import.meta.dirname, '..', 'pnpm-lock.yaml');

const FIRST_PATCHED = {
  dompurify: '3.4.17',
  glob: '14.0.2',
  'happy-dom': '21.0.4',
  minimatch: '11.0.1',
  mongoose: '8.24.7',
} as const;

/**
 * Held to a floor but no longer in the tree, so "still finds" is not asked of
 * them: glob left with react-email 6.11.16.
 */
const NO_LONGER_LOCKED: ReadonlySet<string> = new Set(['glob']);

const parts = (version: string): number[] => version.split('.').map(Number);

/** Plain `x.y.z` comparison: the first part that differs decides. */
const isBelow = (version: string, floor: string): boolean => {
  const floorParts = parts(floor);
  const difference = parts(version)
    .map((part, index) => part - (floorParts.at(index) ?? 0))
    .find((delta) => delta !== 0);

  return (difference ?? 0) < 0;
};

/**
 * An unscoped lockfile package key, `  name@x.y.z:` (or `…@x.y.z(peer…):`).
 * Both packages tracked here are unscoped.
 */
const PACKAGE_KEY = /^ {2}([a-z-]+)@(\d+\.\d+\.\d+)[:(]/gm;

/** Every version of `name` the lockfile resolves. */
const lockedVersions = (lockfile: string, name: string): string[] =>
  [...lockfile.matchAll(PACKAGE_KEY)]
    .filter(([, packageName]) => packageName === name)
    .map(([, , version = '']) => version);

describe('patched transitive dependencies', () => {
  const lockfile = readFileSync(LOCKFILE, 'utf8');

  it.each(Object.entries(FIRST_PATCHED))('resolves no %s below %s', (name, floor) => {
    expect(lockedVersions(lockfile, name).filter((version) => isBelow(version, floor))).toEqual([]);
  });

  it.each(Object.keys(FIRST_PATCHED).filter((name) => !NO_LONGER_LOCKED.has(name)))(
    'still finds %s in the lockfile',
    (name) => {
      expect(lockedVersions(lockfile, name)).not.toEqual([]);
    }
  );
});

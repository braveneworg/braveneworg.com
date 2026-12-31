/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { readFileSync } from 'node:fs';
import * as path from 'node:path';

/**
 * Transitive packages that have had advisories, each held at its first patched
 * version (mongoose at the one Payload pins). A lockfile regenerated or downgraded back onto a vulnerable version
 * fails here. A package locked at two majors has a floor for each.
 *
 * - `dompurify`, `domutils`, `glob` and `happy-dom`: a parent's own range stops
 *   short of the fix, so the `overrides` in `pnpm-workspace.yaml` lift them.
 *   The reason for each is written there.
 * - `mongoose` and `mongodb`: `@payloadcms/db-mongodb` pins mongoose exactly,
 *   and the last mongoose 8 still holds the driver on 6.20. Payload 3.97.0 moves to mongoose
 *   9.13.6 and driver 7.9, so Payload's own upgrade lifts both.
 * - The rest are inside their parents' ranges: only the lockfile holds them.
 */
const LOCKFILE = path.join(import.meta.dirname, '..', 'pnpm-lock.yaml');

const FIRST_PATCHED: Readonly<Record<string, readonly string[]>> = {
  '@isaacs/nonrecursive-glob-match': ['1.1.11'],
  'cross-spawn': ['7.1.1'],
  dompurify: ['3.5.0'],
  domutils: ['4.1.0'],
  'engine.io': ['6.6.13'],
  'es-toolkit': ['1.53.1'],
  glob: ['15.0.14'],
  'happy-dom': ['21.0.4'],
  'js-yaml': ['4.3.3'],
  minimatch: ['11.0.25'],
  mongodb: ['7.9.0'],
  mongoose: ['9.13.6'],
  parse5: ['8.1.1'],
  semver: ['6.3.2', '7.8.6'],
  vite: ['8.3.7'],
  ws: ['8.23.4'],
};

const parts = (version: string): number[] => version.split('.').map(Number);

/** Plain `x.y.z` comparison: the first part that differs decides. */
const isBelow = (version: string, floor: string): boolean => {
  const floorParts = parts(floor);
  const difference = parts(version)
    .map((part, index) => part - (floorParts.at(index) ?? 0))
    .find((delta) => delta !== 0);

  return (difference ?? 0) < 0;
};

/** Below the floor of its own major, or below every floor when it has none. */
const isVulnerable = (version: string, floors: readonly string[]): boolean => {
  const sameMajor = floors.filter((floor) => parts(floor).at(0) === parts(version).at(0));

  return (sameMajor.length > 0 ? sameMajor : floors).every((floor) => isBelow(version, floor));
};

/** A lockfile package key, `  name@x.y.z:` or `  '@scope/name@x.y.z':`, peers or not. */
const PACKAGE_KEY = /^ {2}'?([^\s'(]+)@(\d+\.\d+\.\d+)[:(']/gm;

/** Every version of `name` the lockfile resolves. */
const lockedVersions = (lockfile: string, name: string): string[] =>
  [...lockfile.matchAll(PACKAGE_KEY)]
    .filter(([, packageName]) => packageName === name)
    .map(([, , version = '']) => version);

describe('isVulnerable', () => {
  it.each([
    ['7.8.5', true],
    ['7.8.6', false],
    ['6.3.1', true],
    ['6.3.2', false],
    ['5.7.2', true],
    ['8.0.0', false],
  ])('judges %s against floors for majors 6 and 7: %s', (version, expected) => {
    expect(isVulnerable(version, ['6.3.2', '7.8.6'])).toBe(expected);
  });
});

describe('patched transitive dependencies', () => {
  const lockfile = readFileSync(LOCKFILE, 'utf8');

  it.each(Object.entries(FIRST_PATCHED))('resolves no %s below %s', (name, floors) => {
    expect(lockedVersions(lockfile, name).filter((version) => isVulnerable(version, floors))).toEqual([]);
  });

  it.each(Object.keys(FIRST_PATCHED))('still finds %s in the lockfile', (name) => {
    expect(lockedVersions(lockfile, name)).not.toEqual([]);
  });
});

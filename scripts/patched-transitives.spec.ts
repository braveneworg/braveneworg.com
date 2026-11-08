import { readFileSync } from 'node:fs';
import * as path from 'node:path';

/**
 * Payload 3.93.0 pulls in two packages at versions with open advisories, and
 * its own ranges do not reach the fix: `monaco-editor` (the admin code editor)
 * pins `dompurify` 3.4.15, and `@lexical/headless` asks for `happy-dom`
 * ^20.9.0, while the patches are 3.4.17 and 21.0.4. The `overrides` in
 * `pnpm-workspace.yaml` lift both; this spec fails if a lockfile regenerated
 * without them brings the old versions back.
 */
const LOCKFILE = path.join(import.meta.dirname, '..', 'pnpm-lock.yaml');

const FIRST_PATCHED = {
  dompurify: '3.4.17',
  'happy-dom': '21.0.4',
} as const;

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

  it.each(Object.keys(FIRST_PATCHED))('still finds %s in the lockfile', (name) => {
    expect(lockedVersions(lockfile, name)).not.toEqual([]);
  });
});

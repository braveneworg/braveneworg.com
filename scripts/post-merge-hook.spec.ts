/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { mkdirSync, writeFileSync } from 'node:fs';
import * as path from 'node:path';

import { CONCURRENT_HOOK_TIMEOUT_MS, type Fixture, git, hookTest, readPnpmLog, runHook } from './husky-test-utils';

/**
 * Behavioural tests for `.husky/post-merge`.
 *
 * The hook reinstalls dependencies when a merge touched the lockfile or
 * package.json. Its guard — "can I even determine the previous HEAD?" — is what
 * makes the rest reachable, so the first test pins that the guard fires ONLY in
 * the fixture that genuinely has no reflog entry. Without that, a fixture built
 * wrongly would take the early exit and every other test here would pass
 * vacuously.
 */

/** Commit a file, creating the HEAD@{1} reflog entry post-merge needs. */
const commitFile = (fixture: Fixture, relativePath: string, contents: string): void => {
  const target = path.join(fixture.local, relativePath);

  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, contents);
  git(fixture.local, 'add', relativePath);
  git(fixture.local, 'commit', '-m', `chore: touch ${relativePath}`);
};

// Concurrent: every test has a repository pair of its own (`hookTest`), and
// what each one waits on is a hook running in a child process.
describe.concurrent('post-merge hook', { timeout: CONCURRENT_HOOK_TIMEOUT_MS }, () => {
  // createFixture makes exactly one commit, so the reflog holds a single entry
  // and HEAD@{1} does not resolve.
  hookTest('exits quietly when the previous HEAD cannot be determined', async ({ fixture, expect }) => {
    const result = await runHook(fixture, { hook: 'post-merge' });

    expect({ code: result.code, log: readPnpmLog(fixture) }).toEqual({ code: 0, log: '' });
  });

  hookTest('reinstalls dependencies when the lockfile changed', async ({ fixture, expect }) => {
    commitFile(fixture, 'pnpm-lock.yaml', 'lockfileVersion: 9.0\n');

    const result = await runHook(fixture, { hook: 'post-merge' });

    expect({ code: result.code, log: readPnpmLog(fixture) }).toEqual({
      code: 0,
      log: expect.stringContaining('install'),
    });
  });

  hookTest('reinstalls dependencies when package.json changed', async ({ fixture, expect }) => {
    commitFile(fixture, 'package.json', '{ "name": "fixture" }\n');

    expect(readPnpmLog(fixture)).toBe('');

    await runHook(fixture, { hook: 'post-merge' });

    expect(readPnpmLog(fixture)).toContain('install');
  });

  hookTest('does nothing when only source changed', async ({ fixture, expect }) => {
    commitFile(fixture, 'src/thing.ts', 'export const x = 1;\n');

    const result = await runHook(fixture, { hook: 'post-merge' });

    expect({ code: result.code, log: readPnpmLog(fixture) }).toEqual({ code: 0, log: '' });
  });

  // The grep is anchored, so a lockfile nested somewhere else is not this
  // repository's lockfile and must not trigger a reinstall.
  hookTest('ignores a lockfile in a subdirectory', async ({ fixture, expect }) => {
    commitFile(fixture, 'vendor/pnpm-lock.yaml', 'lockfileVersion: 9.0\n');

    expect(readPnpmLog(fixture)).toBe('');

    await runHook(fixture, { hook: 'post-merge' });

    expect(readPnpmLog(fixture)).toBe('');
  });
});

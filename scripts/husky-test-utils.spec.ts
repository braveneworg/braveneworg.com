/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { existsSync } from 'node:fs';

import { cleanupFixture, createFixture, type Fixture, git, hookTest, runHook } from './husky-test-utils';

/**
 * Tests for the hook harness itself, where its behaviour is not already pinned
 * by a hook spec passing.
 */

// The hook specs run their tests at the same time, which is only safe while
// no two tests share a repository: one test's commit would be another test's
// "nothing changed". And a fixture that outlives its test fills the temporary
// directory with a repository pair per test, on every run.
describe('hookTest', () => {
  const roots: string[] = [];

  // Checked once both tests are done, in whichever order the shuffle ran them.
  afterAll(() => {
    expect({ distinct: new Set(roots).size, leftBehind: roots.filter((root) => existsSync(root)) }).toEqual({
      distinct: 2,
      leftBehind: [],
    });
  });

  hookTest.for([['one test'], ['the next']])('hands %s a repository pair of its own', (_test, { fixture }) => {
    roots.push(fixture.root);

    expect(git(fixture.local, 'log', '--format=%s')).toBe('chore: initial commit');
  });
});

describe('runHook', () => {
  let fixture: Fixture;

  beforeEach(() => {
    fixture = createFixture();
  });

  afterEach(() => {
    cleanupFixture(fixture);
  });

  // Most hooks never read stdin, and writing to a pipe whose reader has exited
  // raises EPIPE. On Linux even the empty write `runHook` makes for no stdin
  // can hit it; on any platform a write larger than the pipe buffer always
  // does. Unhandled, that error is an uncaught exception that fails the whole
  // run — it did on CI, in three hook specs at once — though every test passed.
  it('resolves with the exit code when the hook exits without reading its stdin', async () => {
    // post-merge exits 0 at once here: the fixture's single commit leaves no
    // HEAD@{1} to diff against.
    const result = await runHook(fixture, { hook: 'post-merge', stdin: 'x'.repeat(1024 * 1024) });

    expect(result.code).toBe(0);
  });
});

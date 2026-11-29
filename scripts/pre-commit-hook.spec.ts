/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { mkdirSync, writeFileSync } from 'node:fs';
import * as path from 'node:path';

import {
  cleanupFixture,
  commitFile,
  CONCURRENT_HOOK_TIMEOUT_MS,
  createUnbornFixture,
  type Fixture,
  git,
  hookTest,
  readPnpmLog,
  restrictedPath,
  runHook,
  type RunHookOptions,
  stub,
} from './husky-test-utils';

/**
 * Behavioural tests for `.husky/pre-commit`.
 *
 * This hook had none, and it is the one that performs a destructive side
 * effect: `git reset` when it refuses a commit on a protected branch.
 */

/** Write a file into the fixture repo and stage it. */
const stageFile = (fixture: Fixture, relativePath: string, contents = 'export const x = 1;\n'): void => {
  const target = path.join(fixture.local, relativePath);

  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, contents);
  git(fixture.local, 'add', relativePath);
};

const runPreCommit = (fixture: Fixture, options: Partial<RunHookOptions> = {}) =>
  runHook(fixture, {
    hook: 'pre-commit',
    // gitleaks is probed with `command -v`. A developer machine that has it
    // installed would otherwise take a different branch than CI, so the search
    // path is pinned and the tool is stubbed in explicitly when wanted.
    path: restrictedPath(fixture),
    ...options,
  });

// Concurrent: every test has a repository pair of its own (`hookTest`), and
// what each one waits on is a hook running in a child process.
describe.concurrent('pre-commit hook', { timeout: CONCURRENT_HOOK_TIMEOUT_MS }, () => {
  // The hook refuses `main` outright, so every test starts on a feature branch.
  hookTest.beforeEach(({ fixture }) => {
    git(fixture.local, 'checkout', '-b', 'feat/thing');
  });

  describe('branch protection', () => {
    hookTest('refuses a commit on main', async ({ fixture, expect }) => {
      git(fixture.local, 'checkout', 'main');
      stageFile(fixture, 'src/thing.ts');

      const result = await runPreCommit(fixture);

      expect(result.code).toBe(1);
    });

    // The destructive part, and the reason this file exists: refusing the
    // commit also unstages everything. Pinned explicitly so it can never become
    // an accident.
    hookTest('unstages the work it refuses', async ({ fixture, expect }) => {
      git(fixture.local, 'checkout', 'main');
      stageFile(fixture, 'src/thing.ts');

      await runPreCommit(fixture);

      expect(git(fixture.local, 'diff', '--cached', '--name-only')).toBe('');
    });

    hookTest('allows a commit on a feature branch', async ({ fixture, expect }) => {
      stageFile(fixture, 'src/thing.ts');

      expect((await runPreCommit(fixture)).code).toBe(0);
    });
  });

  describe('preconditions', () => {
    hookTest('refuses a commit with nothing staged', async ({ fixture, expect }) => {
      expect((await runPreCommit(fixture)).code).toBe(1);
    });

    // A merge whose result is HEAD's own tree, as when the other side only
    // changed a file this branch deleted, stages nothing. git allows that
    // commit, and refusing it made such a merge impossible to conclude.
    hookTest(
      'allows concluding a merge that stages nothing, and still runs the checks',
      async ({ fixture, expect }) => {
        git(fixture.local, 'checkout', '-b', 'other');
        commitFile(fixture.local, 'src/other.ts', 'feat: other');
        git(fixture.local, 'checkout', 'feat/thing');
        git(fixture.local, 'merge', '--no-commit', '--strategy=ours', 'other');

        const result = await runPreCommit(fixture);

        expect({ code: result.code, ranLintStaged: /exec lint-staged/.test(readPnpmLog(fixture)) }).toEqual({
          code: 0,
          ranLintStaged: true,
        });
      }
    );

    // git passes no arguments to pre-commit, so the `--amend` skip this hook
    // used to carry could never fire. Pinned as an argument the hook ignores,
    // so nobody reintroduces the branch believing it worked.
    hookTest('runs the checks even when handed an --amend argument', async ({ fixture, expect }) => {
      stageFile(fixture, 'src/thing.ts');

      const result = await runPreCommit(fixture, { args: ['--amend'] });

      expect({ code: result.code, ranTests: /exec vitest run/.test(readPnpmLog(fixture)) }).toEqual({
        code: 0,
        ranTests: true,
      });
    });
  });

  describe('secret scanning', () => {
    hookTest('continues when gitleaks is not installed', async ({ fixture, expect }) => {
      stageFile(fixture, 'src/thing.ts');

      const result = await runPreCommit(fixture);

      expect(result.code).toBe(0);
    });

    hookTest('refuses the commit when gitleaks reports a leak', async ({ fixture, expect }) => {
      stub(fixture, 'gitleaks', 'exit 1');
      stageFile(fixture, 'src/thing.ts');

      expect((await runPreCommit(fixture)).code).toBe(1);
    });

    hookTest('continues when gitleaks finds nothing', async ({ fixture, expect }) => {
      stub(fixture, 'gitleaks', 'exit 0');
      stageFile(fixture, 'src/thing.ts');

      expect((await runPreCommit(fixture)).code).toBe(0);
    });
  });

  describe('gates', () => {
    hookTest('refuses the commit when lint-staged fails', async ({ fixture, expect }) => {
      stageFile(fixture, 'src/thing.ts');

      const result = await runPreCommit(fixture, { env: { PNPM_FAIL: 'exec lint-staged*' } });

      expect(result.code).toBe(1);
    });

    hookTest('refuses the commit when the changed-file tests fail', async ({ fixture, expect }) => {
      stageFile(fixture, 'src/thing.ts');

      const result = await runPreCommit(fixture, { env: { PNPM_FAIL: 'exec vitest*' } });

      expect(result.code).toBe(1);
    });

    hookTest('runs the changed-file tests for a source file', async ({ fixture, expect }) => {
      stageFile(fixture, 'src/thing.ts');

      await runPreCommit(fixture);

      expect(readPnpmLog(fixture)).toMatch(/exec vitest run/);
    });

    // A commit that touches only spec files is exactly the commit whose test
    // behaviour changed, and it was the one commit that ran no tests at all:
    // the changed-file filter drops anything matching `.spec.` before asking
    // whether the list is empty.
    hookTest('runs the tests for a commit that touches only spec files', async ({ fixture, expect }) => {
      stageFile(fixture, 'src/thing.spec.ts');

      await runPreCommit(fixture);

      expect(readPnpmLog(fixture)).toMatch(/exec vitest run/);
    });

    hookTest('skips the tests when no TypeScript changed', async ({ fixture, expect }) => {
      stageFile(fixture, 'docs/notes.md', '# notes\n');

      await runPreCommit(fixture);

      expect(readPnpmLog(fixture)).not.toMatch(/exec vitest run/);
    });

    // `vitest --changed` diffs the module graph, which cannot see a shell
    // script — so editing a hook used to run none of the specs that cover it,
    // the same blind spot as the spec filter one level out.
    hookTest('runs the hook specs when a hook itself changed', async ({ fixture, expect }) => {
      stageFile(fixture, '.husky/pre-push', '#!/bin/sh\nexit 0\n');

      await runPreCommit(fixture);

      expect(readPnpmLog(fixture)).toMatch(/exec vitest run scripts/);
    });

    hookTest('does not run the hook specs when no hook changed', async ({ fixture, expect }) => {
      stageFile(fixture, 'src/thing.ts');

      await runPreCommit(fixture);

      expect(readPnpmLog(fixture)).not.toMatch(/exec vitest run scripts/);
    });
  });
});

describe('pre-commit hook on the very first commit', () => {
  // `vitest --changed HEAD` needs a HEAD to diff against; without one it
  // exits 128 and the initial commit becomes impossible.
  //
  // On a feature branch, because pre-commit refuses `main` with no seeding
  // exception — so the first commit of a repository is only ever legal off
  // main. That is consistent with this repo's "never commit to main" rule,
  // but note it means the comment at pre-commit:11-15, which frames
  // --show-current as what makes the first commit possible, only holds once
  // you have branched.
  it('runs the whole suite rather than a --changed scope', async ({ onTestFinished }) => {
    const unborn = createUnbornFixture();

    onTestFinished(() => cleanupFixture(unborn));
    git(unborn.local, 'checkout', '-b', 'feat/thing');
    stageFile(unborn, 'src/thing.ts');

    const result = await runHook(unborn, { hook: 'pre-commit', path: restrictedPath(unborn) });

    expect({ code: result.code, log: readPnpmLog(unborn) }).toEqual({
      code: 0,
      log: expect.stringMatching(/exec vitest run\s*$/m),
    });
  });
});

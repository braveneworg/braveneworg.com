/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { writeFileSync } from 'node:fs';
import * as path from 'node:path';

import { CONCURRENT_HOOK_TIMEOUT_MS, type Fixture, hookTest, readPnpmLog, runHook } from './husky-test-utils';

/**
 * Behavioural tests for `.husky/commit-msg`.
 *
 * The hook's only decision is which subjects to wave through without invoking
 * commitlint. Asserting the exit code alone cannot tell "skipped" from "ran and
 * passed", so every case also checks whether commitlint was reached — the
 * stubbed `pnpm` records that.
 */

const runCommitMsg = (fixture: Fixture, message: string) => {
  const messageFile = path.join(fixture.tmp, 'COMMIT_EDITMSG');

  writeFileSync(messageFile, `${message}\n`);

  return runHook(fixture, { args: [messageFile], hook: 'commit-msg' });
};

// Concurrent: every test has a repository pair of its own (`hookTest`), and
// what each one waits on is a hook running in a child process.
describe.concurrent('commit-msg hook', { timeout: CONCURRENT_HOOK_TIMEOUT_MS }, () => {
  // git writes these subjects itself, so holding them to Conventional Commits
  // would block ordinary merges and rebases.
  describe('subjects git generates', () => {
    hookTest.for([
      ['Merge branch "main" into feat/thing'],
      ['Revert "feat: a thing"'],
      ['fixup! feat: a thing'],
      ['squash! feat: a thing'],
      ['amend! feat: a thing'],
    ])('skips commitlint for %s', async ([message = ''], { fixture, expect }) => {
      const result = await runCommitMsg(fixture, message);

      expect({ code: result.code, ranCommitlint: readPnpmLog(fixture).includes('commitlint') }).toEqual({
        code: 0,
        ranCommitlint: false,
      });
    });

    // The patterns match a prefix, so a subject that merely starts with a
    // similar word must still be linted.
    hookTest('does not skip a subject that only looks generated', async ({ fixture, expect }) => {
      await runCommitMsg(fixture, 'Merged the thing');

      expect(readPnpmLog(fixture)).toContain('commitlint');
    });
  });

  describe('ordinary subjects', () => {
    hookTest('passes the message file to commitlint', async ({ fixture, expect }) => {
      const result = await runCommitMsg(fixture, 'feat: ✨ a thing');

      expect({ code: result.code, log: readPnpmLog(fixture) }).toEqual({
        code: 0,
        log: expect.stringContaining('exec commitlint --edit'),
      });
    });

    hookTest('rejects the commit when commitlint fails', async ({ fixture, expect }) => {
      const messageFile = path.join(fixture.tmp, 'COMMIT_EDITMSG');

      writeFileSync(messageFile, 'not a conventional commit\n');

      const result = await runHook(fixture, {
        args: [messageFile],
        env: { PNPM_FAIL: 'exec commitlint*' },
        hook: 'commit-msg',
      });

      expect(result.code).toBe(1);
    });
  });
});

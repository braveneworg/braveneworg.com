/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The owner's limit on every guide (root AGENTS.md, "Keeping these guides short"). */
const MAX_AGENTS_LINES = 200;

const ROOT = join(import.meta.dirname, '..');

// Every guide git tracks or would track, so `.gitignore` keeps dependencies,
// build output and the agents' worktrees out. `fs.globSync` would also skip
// the dot-directories, `.github/` and `.husky/`, which hold guides of their own.
const guidesOnDisk = (): string[] =>
  execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', 'AGENTS.md', '**/AGENTS.md'], {
    cwd: ROOT,
    encoding: 'utf-8',
  })
    .split('\n')
    .filter((file) => file !== '')
    .toSorted();

/** Lines as `wc -l` counts them: a final newline closes the last line. */
const lineCount = (content: string): number => {
  const lines = content.split('\n');

  return content.endsWith('\n') ? lines.length - 1 : lines.length;
};

describe('AGENTS.md guides', () => {
  it('finds the root guide and the guides in dot-directories', () => {
    expect(guidesOnDisk()).toEqual(expect.arrayContaining(['AGENTS.md', '.github/AGENTS.md', '.husky/AGENTS.md']));
  });

  // The root guide and every nested one are loaded into an agent's context
  // whole; past this length they are skimmed, not read (root AGENTS.md,
  // "Keeping these guides short").
  it.each(guidesOnDisk())(`keeps %s at ${MAX_AGENTS_LINES} lines or fewer`, (file) => {
    expect(lineCount(readFileSync(join(ROOT, file), 'utf-8'))).toBeLessThanOrEqual(MAX_AGENTS_LINES);
  });
});

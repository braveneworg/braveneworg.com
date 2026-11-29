/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';

import config from './lint-staged.config.mjs';

interface Task {
  commands: unknown[];
  fileList: { filepath: string }[];
}

interface GenerateTasksModule {
  generateTasks: (options: {
    config: typeof config;
    cwd: string;
    files: { filepath: string; status: string }[];
  }) => Task[];
}

const REPO_ROOT = import.meta.dirname;
const OXLINT_BIN = join(REPO_ROOT, 'node_modules/.bin/oxlint');

// lint-staged's own task builder, so these specs glob exactly as the hook does
// (picomatch, with `matchBase` for patterns that have no slash). Its `exports`
// map hides `lib/` and it ships no types for it, hence the path and the cast.
const { generateTasks } = (await import(
  join(REPO_ROOT, 'node_modules/lint-staged/lib/generateTasks.js')
)) as GenerateTasksModule;

/** The commands lint-staged would run on `file`, as their command strings. */
const commandsFor = (file: string): string[] =>
  generateTasks({ config, cwd: REPO_ROOT, files: [{ filepath: join(REPO_ROOT, file), status: 'A' }] })
    .filter(({ fileList }) => fileList.length > 0)
    .flatMap(({ commands }) => commands)
    .filter((command): command is string => typeof command === 'string');

const tool = (command: string): string => command.split(' ')[0] ?? '';

/** Every code file at the repo root that git tracks: `next.config.ts`, `prettier.config.js`, … */
const rootCodeFiles = execFileSync('git', ['ls-files'], { cwd: REPO_ROOT, encoding: 'utf-8' })
  .split('\n')
  .filter((file) => !file.includes('/') && /\.[cm]?[jt]s$/.test(file));

describe('lint-staged config', () => {
  it('finds the root config files to check', () => {
    expect(rootCodeFiles).toEqual(
      expect.arrayContaining(['next.config.ts', 'prettier.config.js', 'lint-staged.config.mjs'])
    );
  });

  it.each(rootCodeFiles)('runs oxlint and prettier on a staged %s', (file) => {
    expect(commandsFor(file).map(tool)).toEqual(expect.arrayContaining(['oxlint', 'prettier']));
  });

  // Entries run concurrently, so two `--fix` passes on one file would race.
  it.each(['next.config.ts', 'src/app/page.tsx', 'scripts/seed.ts', 'types/thing.ts', 'e2e/nav.spec.ts'])(
    'runs oxlint once on %s',
    (file) => {
      expect(
        commandsFor(file)
          .map(tool)
          .filter((name) => name === 'oxlint')
      ).toHaveLength(1);
    }
  );

  // `vitest.config.ts` and `postcss.config.mjs` are in `.oxlintrc.json`'s
  // ignorePatterns, and oxlint exits 1 when every file it is given is ignored.
  it('passes a commit that stages only root files oxlint ignores', () => {
    const [oxlint = ''] = commandsFor('vitest.config.ts').filter((command) => tool(command) === 'oxlint');
    const result = spawnSync(
      OXLINT_BIN,
      [...oxlint.split(' ').slice(1), join(REPO_ROOT, 'vitest.config.ts'), join(REPO_ROOT, 'postcss.config.mjs')],
      { cwd: REPO_ROOT, encoding: 'utf-8' }
    );

    expect(result.status).toBe(0);
  });

  // `src/payload-types.ts` is generated and ignored the same way; a commit that
  // only regenerates it (a collection change, a build's typegen) must pass.
  it('passes a commit that stages only the generated Payload types', () => {
    const [oxlint = ''] = commandsFor('src/payload-types.ts').filter((command) => tool(command) === 'oxlint');
    const result = spawnSync(OXLINT_BIN, [...oxlint.split(' ').slice(1), join(REPO_ROOT, 'src/payload-types.ts')], {
      cwd: REPO_ROOT,
      encoding: 'utf-8',
    });

    expect(result.status).toBe(0);
  });
});

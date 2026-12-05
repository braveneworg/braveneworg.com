/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import vitestConfig, { coverageInclude } from '../vitest.config';

/**
 * Proof that this repo's coverage settings can actually FAIL.
 *
 * `vitest.config.spec.ts` asserts the settings are shaped correctly. This spec
 * asserts they WORK: it builds a throwaway project holding one covered module
 * and one module nothing imports, runs a real child `vitest --coverage` against
 * it with THIS repo's `include` (anchored at the fixture's own root, as the
 * repo's is at its own), `exclude` and `thresholds`, and requires the run to
 * fail. The negative control below then deletes `include` and shows the same
 * project sailing through at 100% — which is precisely the regression cf1cce4
 * shipped, restated as an assertion instead of a comment.
 */
const REPO_ROOT = path.join(import.meta.dirname, '..');
const VITEST_BIN = path.join(REPO_ROOT, 'node_modules', '.bin', 'vitest');

/** Generous: a cold child Vitest with coverage instrumentation is not fast. */
const CHILD_RUN_TIMEOUT_MS = 180_000;

/**
 * The fixture MUST live outside any `node_modules`. `@vitest/coverage-v8`
 * discards every V8 coverage result whose URL contains `/node_modules/`
 * (`filterResult` in its `dist/index.js`), so a fixture parked there reports
 * 0 files, 0 statements and an "Unknown%" total — it passes for the wrong
 * reason and proves nothing.
 *
 * A temp directory is therefore the right home, and it costs nothing: the
 * generated config below is a PLAIN OBJECT, not `defineConfig(...)`, so the
 * fixture imports nothing and needs no view of this repo's dependencies. Keep
 * it that way — adding an import to the fixture would need a `node_modules`
 * symlink to resolve.
 *
 * The directory is named by its REAL path. On macOS the temp directory is
 * reached through a symlink (`/var` for `/private/var`), the child reports
 * each file under the real one, and `include` is anchored at the root it is
 * given: built from the symlinked name, it would match no file.
 */
const makeFixtureDir = (): string => realpathSync(mkdtempSync(path.join(tmpdir(), 'coverage-gate-fixture-')));

interface CoverageSettings {
  exclude: readonly string[];
  thresholds: unknown;
}

/**
 * Read the REAL coverage settings out of `vitest.config.ts`. Deliberately not
 * hardcoded — the point of the fixture is to exercise whatever this repo
 * currently configures, so a change to the globs changes what is proven here.
 */
const realCoverageSettings = (): CoverageSettings => {
  const coverage = vitestConfig({ command: 'serve', mode: 'test' }).test?.coverage;
  const exclude = coverage?.exclude;
  const thresholds = coverage?.thresholds;

  if (exclude === undefined || thresholds === undefined) {
    throw new Error('vitest.config.ts is missing coverage exclude or thresholds');
  }

  return { exclude, thresholds };
};

const buildFixtureConfig = (fixtureDir: string, options: { readonly withInclude: boolean }): string => {
  const { exclude, thresholds } = realCoverageSettings();
  // The repo's own `include` names the repo's root. The fixture's is the same
  // function of its own root.
  const include = coverageInclude(fixtureDir);

  return [
    'export default {',
    '  test: {',
    '    globals: true,',
    '    coverage: {',
    "      provider: 'v8',",
    '      enabled: true,',
    "      reporter: ['json-summary'],",
    ...(options.withInclude ? [`      include: ${JSON.stringify(include)},`] : []),
    `      exclude: ${JSON.stringify(exclude)},`,
    `      thresholds: ${JSON.stringify(thresholds)},`,
    '    },',
    '  },',
    '};',
    '',
  ].join('\n');
};

const writeFixtureConfig = (fixtureDir: string, options: { readonly withInclude: boolean }): void => {
  rmSync(path.join(fixtureDir, 'coverage'), { force: true, recursive: true });
  writeFileSync(path.join(fixtureDir, 'vitest.config.ts'), buildFixtureConfig(fixtureDir, options));
};

/** A child process failure carries the exit code that `execFileSync` threw on. */
const exitStatusOf = (error: unknown): number => {
  if (typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number') {
    return error.status;
  }

  throw error;
};

const runFixtureVitest = (fixtureDir: string): number => {
  // The parent Vitest exports these; leaving them set makes the child believe it
  // is a worker of this run and adopt the wrong pool identity.
  const env = { ...process.env };
  delete env.VITEST;
  delete env.VITEST_POOL_ID;
  delete env.VITEST_WORKER_ID;

  try {
    execFileSync(VITEST_BIN, ['run', '--coverage', '--silent', '--pool=forks', '--maxWorkers=1'], {
      cwd: fixtureDir,
      encoding: 'utf-8',
      env,
      stdio: 'pipe',
    });

    return 0;
  } catch (error) {
    return exitStatusOf(error);
  }
};

interface SummaryEntry {
  statements: { pct: number };
}

type CoverageSummary = Record<string, SummaryEntry>;

const readFixtureSummary = (fixtureDir: string): CoverageSummary => {
  const raw: unknown = JSON.parse(readFileSync(path.join(fixtureDir, 'coverage', 'coverage-summary.json'), 'utf-8'));

  if (typeof raw !== 'object' || raw === null) {
    throw new Error('The fixture produced no usable coverage-summary.json');
  }

  return raw as CoverageSummary;
};

const entryFor = (summary: CoverageSummary, relativePath: string): SummaryEntry | undefined =>
  Object.entries(summary).find(([key]) => key.endsWith(`${path.sep}${relativePath}`))?.[1];

const uncoveredEntry = (summary: CoverageSummary): SummaryEntry | undefined =>
  entryFor(summary, path.join('src', 'uncovered.ts'));

/** One covered module, its spec, and one module nothing imports, all under `src/`. */
const writeSourceSet = (projectDir: string): void => {
  mkdirSync(path.join(projectDir, 'src'), { recursive: true });
  writeFileSync(
    path.join(projectDir, 'src', 'covered.ts'),
    'export const covered = (value: number): number => value * 2;\n'
  );
  writeFileSync(
    path.join(projectDir, 'src', 'covered.spec.ts'),
    [
      "import { covered } from './covered';",
      '',
      "it('doubles', () => {",
      '  expect(covered(2)).toBe(4);',
      '});',
      '',
    ].join('\n')
  );
  // Imported by nothing. Under `include` it must surface at 0%; without
  // `include` the v8 provider never hears about it.
  writeFileSync(
    path.join(projectDir, 'src', 'uncovered.ts'),
    'export const uncovered = (value: number): number => value + 1;\n'
  );
};

/**
 * A module beside `src/`, as `next.config.ts` is, with a spec that loads it and
 * leaves a branch untaken. It is no part of the measured set.
 */
const writeModuleOutsideSource = (projectDir: string): void => {
  writeFileSync(
    path.join(projectDir, 'outside.ts'),
    "export const outside = (value: number): string => (value > 0 ? 'positive' : 'not positive');\n"
  );
  writeFileSync(
    path.join(projectDir, 'outside.spec.ts'),
    [
      "import { outside } from './outside';",
      '',
      "it('names a positive number', () => {",
      "  expect(outside(1)).toBe('positive');",
      '});',
      '',
    ].join('\n')
  );
};

describe('the coverage gate against a real child run', () => {
  let fixtureDir: string;

  beforeAll(() => {
    fixtureDir = makeFixtureDir();

    writeSourceSet(fixtureDir);
  });

  afterAll(() => {
    rmSync(fixtureDir, { force: true, recursive: true });
  });

  it(
    'fails the run and reports the unimported module at 0%',
    () => {
      writeFixtureConfig(fixtureDir, { withInclude: true });

      const status = runFixtureVitest(fixtureDir);
      const summary = readFixtureSummary(fixtureDir);

      // `toBe(1)`, not `not.toBe(0)`: vitest exits 1 when thresholds are unmet,
      // and a looser assertion would also be satisfied by the fixture failing
      // to build or the child crashing — which is exactly how an earlier
      // version of this spec passed while reporting 0/0 statements.
      expect(status).toBe(1);
      expect(uncoveredEntry(summary)?.statements.pct).toBe(0);
      expect(summary.total.statements.pct).toBeLessThan(100);
    },
    CHILD_RUN_TIMEOUT_MS
  );

  // NEGATIVE CONTROL — the same project, the same thresholds, `include` deleted.
  // This is cf1cce4: the unimported module vanishes from the report, the total
  // reads a perfect 100%, and the gate the run is supposed to enforce passes.
  // It is also what makes the assertion above meaningful — that run fails
  // because of `include` specifically, not because the fixture is broken.
  it(
    'passes at a false 100% once include is removed',
    () => {
      writeFixtureConfig(fixtureDir, { withInclude: false });

      const status = runFixtureVitest(fixtureDir);
      const summary = readFixtureSummary(fixtureDir);

      expect(status).toBe(0);
      expect(uncoveredEntry(summary)).toBeUndefined();
      expect(summary.total.statements.pct).toBe(100);
    },
    CHILD_RUN_TIMEOUT_MS
  );
});

/**
 * A project in a directory of the given name, run once: the source set under
 * `src/`, a module beside it, and this repo's coverage settings.
 */
const runCheckoutNamed = (parentDir: string, name: string): CoverageSummary => {
  const checkoutDir = path.join(parentDir, name);

  writeSourceSet(checkoutDir);
  writeModuleOutsideSource(checkoutDir);
  writeFixtureConfig(checkoutDir, { withInclude: true });
  runFixtureVitest(checkoutDir);

  return readFixtureSummary(checkoutDir);
};

// Vitest matches `coverage.include` against each file's ABSOLUTE path and lets
// the glob begin anywhere in it (`isIncluded` in the coverage provider passes
// picomatch `contains: true`). A bare `src/**` therefore also matches
// `…/checkout-src/outside.ts`, from the last three letters of the directory.
describe('the coverage gate in a checkout whose directory ends in src', () => {
  let parentDir: string;
  let summary: CoverageSummary;

  beforeAll(() => {
    parentDir = makeFixtureDir();
    summary = runCheckoutNamed(parentDir, 'checkout-src');
  }, CHILD_RUN_TIMEOUT_MS);

  afterAll(() => {
    rmSync(parentDir, { force: true, recursive: true });
  });

  it('leaves a module outside src out of the report', () => {
    expect(entryFor(summary, 'outside.ts')).toBeUndefined();
  });

  it('still reports the unimported module under src at 0%', () => {
    expect(uncoveredEntry(summary)?.statements.pct).toBe(0);
  });
});

// The anchored glob holds the checkout's path, and a path may hold characters a
// glob gives meaning to. Unescaped, `(copy)` is a group and `[2]` a class, the
// glob matches no file, and the report is empty. Two readers have to accept the
// escaping: picomatch, for a module a test loaded, and tinyglobby, which lists
// the modules no test loaded.
describe('the coverage gate in a checkout whose path holds glob characters', () => {
  let parentDir: string;
  let summary: CoverageSummary;

  beforeAll(() => {
    parentDir = makeFixtureDir();
    summary = runCheckoutNamed(parentDir, 'site (copy) [2]');
  }, CHILD_RUN_TIMEOUT_MS);

  afterAll(() => {
    rmSync(parentDir, { force: true, recursive: true });
  });

  it('reports the module a test loaded', () => {
    expect(entryFor(summary, path.join('src', 'covered.ts'))?.statements.pct).toBe(100);
  });

  it('reports the unimported module at 0%', () => {
    expect(uncoveredEntry(summary)?.statements.pct).toBe(0);
  });
});

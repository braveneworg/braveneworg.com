import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Vercel runs `ignoreCommand` before every Git-triggered build: exit 1 means
 * build, exit 0 means skip and mark the deployment `CANCELED`. The command
 * keys on `VERCEL_ENV` so only the Production Branch (`main`) is ever built;
 * a pull request gets no preview deployment. The main ruleset requires the
 * CI check with an up-to-date branch, so every build is of a tree CI passed.
 */
const REPO_ROOT = import.meta.dirname;

interface VercelConfig {
  $schema?: string;
  ignoreCommand?: string;
}

const config = JSON.parse(readFileSync(join(REPO_ROOT, 'vercel.json'), 'utf-8')) as VercelConfig;

const BUILD = 1;
const SKIP = 0;

/** Exit status of `ignoreCommand` under POSIX `sh` with `VERCEL_ENV` set to `env` (or unset). */
const ignoreExit = (env: string | undefined): number | null => {
  const { VERCEL_ENV: _unset, ...rest } = process.env;
  const result = spawnSync('sh', ['-c', config.ignoreCommand ?? 'exit 2'], {
    cwd: REPO_ROOT,
    encoding: 'utf-8',
    env: env === undefined ? rest : { ...rest, VERCEL_ENV: env },
  });

  return result.status;
};

describe('vercel.json', () => {
  it('declares the schema', () => {
    expect(config.$schema).toBe('https://openapi.vercel.sh/vercel.json');
  });

  it('defines an ignore command', () => {
    expect(config.ignoreCommand).toEqual(expect.any(String));
    expect(config.ignoreCommand).not.toBe('');
  });

  it('builds the production environment', () => {
    expect(ignoreExit('production')).toBe(BUILD);
  });

  it.each([
    ['preview', 'preview'],
    ['development', 'development'],
    ['no environment', undefined],
  ])('skips %s', (_label, env) => {
    expect(ignoreExit(env)).toBe(SKIP);
  });
});

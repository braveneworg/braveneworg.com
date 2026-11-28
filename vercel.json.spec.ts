/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Vercel's Git integration never deploys this project: no preview on a pull
 * request, no production build the moment a commit lands on `main`. The
 * `deploy` job in `.github/workflows/ci.yml` is the only path to production,
 * and it runs after every gate has passed on `main` (`scripts/ci-workflow.spec.ts`).
 */
const REPO_ROOT = import.meta.dirname;

interface VercelConfig {
  $schema?: string;
  git?: { deploymentEnabled?: boolean | Record<string, boolean> };
  ignoreCommand?: string;
}

const config = JSON.parse(readFileSync(join(REPO_ROOT, 'vercel.json'), 'utf-8')) as VercelConfig;

describe('vercel.json', () => {
  it('declares the schema', () => {
    expect(config.$schema).toBe('https://openapi.vercel.sh/vercel.json');
  });

  it('turns off every Git-triggered deployment', () => {
    expect(config.git?.deploymentEnabled).toBe(false);
  });

  // An ignore command would be dead code: nothing reaches the build step.
  it('needs no ignore command', () => {
    expect(config.ignoreCommand).toBeUndefined();
  });
});

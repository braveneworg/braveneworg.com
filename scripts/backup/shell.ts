/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * The IO the entry scripts share: loading the env file the `--env` flag
 * names, reporting, and the real ports of the database commands. Everything
 * with logic of its own lives in the modules beside this one.
 */
import { mkdir, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';

import { type CommandOutput, type LoadEnvResult, mergeEnv } from './cli';
import type { DatabaseCommandPorts } from './database-commands';
import { runTool, verifyGzip, withToolConfig } from './mongo-tools';

/** `process.env` with the named env file laid over it. The file must exist: a silent fallback would back up the wrong database. */
export const loadScriptEnv = async (envFile: string): Promise<LoadEnvResult> => {
  const resolved = path.resolve(envFile);

  try {
    return { ok: true, env: mergeEnv(process.env, await readFile(resolved, 'utf-8')) };
  } catch {
    return { ok: false, error: `Could not read the env file ${resolved}. Pass --env <path> to name another.` };
  }
};

/** The terminal, as a command writes to it: progress on stdout, failures on stderr behind a cross. */
export const terminal: CommandOutput = {
  info: (message) => {
    console.info(message);
  },
  error: (message) => {
    console.error(`✖ ${message}`);
  },
  detail: (message) => {
    console.error(`  ${message}`);
  },
};

/** What `pnpm backup:db` and `pnpm restore:db` run against: this machine, now. */
export const databasePorts = (): DatabaseCommandPorts => ({
  loadEnv: loadScriptEnv,
  withToolConfig,
  runTool: (bin, args) => runTool(bin, args),
  verifyGzip,
  makeDir: (dir) => mkdir(dir, { recursive: true }),
  homedir: homedir(),
  now: new Date(),
  out: terminal,
});

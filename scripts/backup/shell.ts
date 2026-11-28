/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * The few IO helpers the four entry scripts share: loading the env file the
 * `--env` flag names, and reporting. Everything with logic of its own lives in
 * the pure modules beside this one.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { mergeEnv, type ScriptEnv } from './cli';
import { type MongoTarget, parseMongoTarget } from './mongo-target';

export type LoadEnvResult = { ok: true; env: ScriptEnv } | { ok: false; error: string };

/** `process.env` with the named env file laid over it. The file must exist: a silent fallback would back up the wrong database. */
export const loadScriptEnv = async (envFile: string): Promise<LoadEnvResult> => {
  const resolved = path.resolve(envFile);

  try {
    return { ok: true, env: mergeEnv(process.env, await readFile(resolved, 'utf-8')) };
  } catch {
    return { ok: false, error: `Could not read the env file ${resolved}. Pass --env <path> to name another.` };
  }
};

/** Print a failure and hand back the exit code the caller returns. */
export const fail = (message: string): number => {
  console.error(`✖ ${message}`);

  return 1;
};

/** Print a progress line. */
export const info = (message: string): void => {
  console.info(message);
};

export type LoadDatabaseTargetResult =
  { ok: true; env: ScriptEnv; url: string; target: MongoTarget } | { ok: false; error: string };

/** The env file, and the database its `DATABASE_URL` names, in one step for the two database scripts. */
export const loadDatabaseTarget = async (envFile: string): Promise<LoadDatabaseTargetResult> => {
  const loaded = await loadScriptEnv(envFile);
  if (!loaded.ok) {
    return loaded;
  }

  const url = loaded.env.DATABASE_URL ?? '';
  const parsed = parseMongoTarget(url);

  return parsed.ok ? { ok: true, env: loaded.env, url, target: parsed.target } : parsed;
};

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Argument and environment handling shared by the backup and restore scripts.
 * Pure: the shells read files and `process.argv`; this module only interprets
 * what they pass in. It imports nothing through the `@/` alias, which tsx
 * resolves from the working directory: the entry scripts hand in what lives
 * under `src/`.
 */
import path from 'node:path';
import { parseArgs, parseEnv } from 'node:util';

/** An environment such as `process.env`, or the merge of one with an env file. */
export interface ScriptEnv {
  readonly [name: string]: string | undefined;
}

/** What a script declares it accepts beyond `--env`. */
export interface ArgSpec {
  /** Whether the script takes one positional argument (an archive path). */
  positional: 'none' | 'required';
  /** Boolean flags the script understands, without their leading dashes. */
  flags: readonly string[];
}

export interface BackupArgs {
  /** The env file to load, `.env` when not given. */
  envFile: string;
  /** The positional argument, when the spec asks for one. */
  positional: string | undefined;
  /** Each declared flag that was passed, set to true. */
  flags: Readonly<Record<string, boolean>>;
}

/** What reading an env file came to: the environment with the file laid over it, or why it could not be read. */
export type LoadEnvResult = { ok: true; env: ScriptEnv } | { ok: false; error: string };

/** Where a command's lines go: `info` for progress, `error` for the failure it exits 1 after, `detail` for a line under one. */
export interface CommandOutput {
  info: (message: string) => void;
  error: (message: string) => void;
  detail: (message: string) => void;
}

export type ParseBackupArgsResult = { ok: true; args: BackupArgs } | { ok: false; error: string };

const DEFAULT_ENV_FILE = '.env';

/** Interpret `process.argv.slice(2)` against what the script declares. */
export const parseBackupArgs = (argv: readonly string[], spec: ArgSpec): ParseBackupArgsResult => {
  const options: Record<string, { type: 'boolean' | 'string' }> = {
    env: { type: 'string' },
    ...Object.fromEntries(spec.flags.map((flag) => [flag, { type: 'boolean' }])),
  };

  let parsed: ReturnType<typeof parseArgs>;
  try {
    parsed = parseArgs({ args: [...argv], options, allowPositionals: true, strict: true });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }

  const { values, positionals } = parsed;

  if (spec.positional === 'none' && positionals.length > 0) {
    return { ok: false, error: `Unexpected argument: ${positionals.join(' ')}` };
  }
  if (spec.positional === 'required' && positionals.length !== 1) {
    return { ok: false, error: 'Expected the path of an archive as the one positional argument.' };
  }

  const flags: Record<string, boolean> = Object.fromEntries(
    spec.flags
      .filter((flag) => values[flag as keyof typeof values] === true)
      .map((flag): [string, boolean] => [flag, true])
  );

  const envFile = typeof values.env === 'string' && values.env.length > 0 ? values.env : DEFAULT_ENV_FILE;

  return { ok: true, args: { envFile, positional: positionals[0], flags } };
};

/**
 * The process environment with an env file's values laid over it. The file
 * wins, so `--env .env.production.local` targets production even when the
 * shell already carries a `VERCEL_ENV`. Neither input is mutated.
 */
export const mergeEnv = (base: ScriptEnv, envFileContents: string): ScriptEnv => ({
  ...base,
  ...parseEnv(envFileContents),
});

const DEFAULT_BACKUP_DIR = 'projects/braveneworg/backups';

/** Where archives go: `BACKUP_DIR` when set, else the folder beside the project. */
export const resolveBackupDir = (env: ScriptEnv, homedir: string): string => {
  // `||`, not `??`: an empty BACKUP_DIR is as good as none.
  const configured = env.BACKUP_DIR || undefined;

  if (configured === undefined) {
    return path.join(homedir, DEFAULT_BACKUP_DIR);
  }

  return configured.startsWith('~/') ? path.join(homedir, configured.slice(2)) : configured;
};

/** `2026-11-08T14-05-33Z`: a UTC instant with no colons, for filenames. */
export const timestampSlug = (date: Date): string =>
  date
    .toISOString()
    .replace(/\.\d{3}Z$/, 'Z')
    .replaceAll(':', '-');

const PRODUCTION_TOKEN_VARIABLE = 'BLOB_PROD_READ_WRITE_TOKEN';
const PRODUCTION_STORE_ID_VARIABLE = 'BLOB_PROD_STORE_ID';

/** The prefix Vercel's dashboard shows on a store id and the token leaves out. */
const STORE_ID_PREFIX = 'store_';

/** A store id as the token carries it: trimmed, lowercased, without the dashboard's prefix. */
const bareStoreId = (storeId: string): string => {
  const normalised = storeId.trim().toLowerCase();

  return normalised.startsWith(STORE_ID_PREFIX) ? normalised.slice(STORE_ID_PREFIX.length) : normalised;
};

export type ProductionBlobStoreResult = { ok: true; token: string } | { ok: false; error: string };

/** Reads the store id out of a read-write token: `blobStoreId` in `src/lib/blob-origin.ts`. */
export type StoreIdOfToken = (token: string) => string | undefined;

/**
 * The read-write token of the production Blob store, the one store the media
 * scripts act on. They do not follow `VERCEL_ENV` as the site does
 * (`src/lib/blob-token.ts`): a backup names what it protects. The token has to
 * belong to the store `BLOB_PROD_STORE_ID` names, so a token pasted from
 * another store is refused before anything is listed or uploaded. An empty
 * value counts as unset, and no error quotes a value.
 */
export const productionBlobStore = (env: ScriptEnv, storeIdOf: StoreIdOfToken): ProductionBlobStoreResult => {
  const token = env.BLOB_PROD_READ_WRITE_TOKEN;
  // Falsy, not `undefined`: an empty variable is as good as none.
  if (!token) {
    return { ok: false, error: `${PRODUCTION_TOKEN_VARIABLE} is not set, so there is no production store to reach.` };
  }

  const expectedStoreId = bareStoreId(env.BLOB_PROD_STORE_ID ?? '');
  if (expectedStoreId.length === 0) {
    return {
      ok: false,
      error: `${PRODUCTION_STORE_ID_VARIABLE} is not set, so the token cannot be checked against the production store.`,
    };
  }

  const tokenStoreId = storeIdOf(token);
  if (tokenStoreId === undefined) {
    return { ok: false, error: `${PRODUCTION_TOKEN_VARIABLE} is not a Vercel Blob read-write token.` };
  }

  if (tokenStoreId !== expectedStoreId) {
    return {
      ok: false,
      error: `${PRODUCTION_TOKEN_VARIABLE} belongs to a different store than ${PRODUCTION_STORE_ID_VARIABLE} names.`,
    };
  }

  return { ok: true, token };
};

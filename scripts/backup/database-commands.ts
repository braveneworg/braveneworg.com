/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * The two database commands, each one function from its arguments to an exit
 * code: `pnpm backup:db` and `pnpm restore:db`. What a command refuses and
 * the order it works in are here, behind ports for everything it touches
 * (the env file, the MongoDB tools, the filesystem, the clock, the
 * terminal), so the spec crosses the same interface the entry scripts do
 * and no tool is started to find out what a command would have done. The
 * real ports are `databasePorts` in `shell.ts`.
 */
import path from 'node:path';

import {
  type CommandOutput,
  type LoadEnvResult,
  parseBackupArgs,
  resolveBackupDir,
  type ScriptEnv,
  timestampSlug,
} from './cli';
import { type MongoTarget, parseMongoTarget } from './mongo-target';
import { dumpArgs, restoreArgs, type RunToolResult, type VerifyGzipResult } from './mongo-tools';

/** Everything outside itself a database command touches. */
export interface DatabaseCommandPorts {
  /** The process environment with the named env file laid over it. */
  loadEnv: (envFile: string) => Promise<LoadEnvResult>;
  /** Runs the callback with a config file holding the connection string, then removes the file. */
  withToolConfig: <T>(url: string, callback: (configPath: string) => Promise<T>) => Promise<T>;
  runTool: (bin: string, args: readonly string[]) => Promise<RunToolResult>;
  verifyGzip: (filePath: string) => Promise<VerifyGzipResult>;
  makeDir: (dir: string) => Promise<unknown>;
  homedir: string;
  now: Date;
  out: CommandOutput;
}

const INSTALL_HINT = 'Install MongoDB Database Tools (brew install mongodb-database-tools).';

const fail = ({ error }: CommandOutput, message: string): number => {
  error(message);

  return 1;
};

type DatabaseResult = { ok: true; env: ScriptEnv; url: string; target: MongoTarget } | { ok: false; error: string };

/** The env file, and the database its `DATABASE_URL` names. */
const databaseOf = async (envFile: string, { loadEnv }: DatabaseCommandPorts): Promise<DatabaseResult> => {
  const loaded = await loadEnv(envFile);
  if (!loaded.ok) {
    return loaded;
  }

  const url = loaded.env.DATABASE_URL ?? '';
  const parsed = parseMongoTarget(url);

  return parsed.ok ? { ok: true, env: loaded.env, url, target: parsed.target } : parsed;
};

/** How a tool run ended, as a failure line, or nothing when it exited 0. */
const toolFailure = (bin: string, result: RunToolResult, afterStatus = '.'): string | undefined => {
  if (result.kind === 'missing') {
    return `${result.message}. ${INSTALL_HINT}`;
  }

  return result.status === 0 ? undefined : `${bin} exited with status ${result.status}${afterStatus}`;
};

/**
 * `pnpm backup:db`: one gzipped `mongodump` archive of whatever
 * `DATABASE_URL` names, written to `BACKUP_DIR/db/<database>-<instant>.archive.gz`
 * and read back once to prove the gzip is whole. Nothing is ever deleted.
 */
export const backupDatabase = async (argv: readonly string[], ports: DatabaseCommandPorts): Promise<number> => {
  const { out } = ports;
  const parsed = parseBackupArgs(argv, { positional: 'none', flags: [] });
  if (!parsed.ok) {
    return fail(out, parsed.error);
  }
  const { envFile } = parsed.args;

  const database = await databaseOf(envFile, ports);
  if (!database.ok) {
    return fail(out, database.error);
  }
  const { env, url, target } = database;

  const dir = path.join(resolveBackupDir(env, ports.homedir), 'db');
  const archivePath = path.join(dir, `${target.database}-${timestampSlug(ports.now)}.archive.gz`);
  await ports.makeDir(dir);

  out.info(`Backing up ${target.label} (from ${envFile}) to ${archivePath}`);

  const result = await ports.withToolConfig(url, (configPath) =>
    ports.runTool('mongodump', dumpArgs({ configPath, archivePath }))
  );
  const failure = toolFailure('mongodump', result, `; the archive at ${archivePath} is not trustworthy.`);
  if (failure !== undefined) {
    return fail(out, failure);
  }

  const verified = await ports.verifyGzip(archivePath);
  if (!verified.ok) {
    return fail(out, `The archive did not read back cleanly (${verified.error}); do not rely on ${archivePath}.`);
  }

  out.info(`✔ Backup complete: ${archivePath} (${verified.bytes} bytes uncompressed)`);

  return 0;
};

/**
 * `pnpm restore:db <archive>`: `mongorestore --drop` of one archive into
 * whatever `DATABASE_URL` names. A target that is not on this machine needs
 * `--allow-remote`, because the same env file that backs production up
 * would otherwise restore over it. The archive is read back before any tool
 * is started: `--drop` drops a collection before it finds the archive cut
 * short.
 */
export const restoreDatabase = async (argv: readonly string[], ports: DatabaseCommandPorts): Promise<number> => {
  const { out } = ports;
  const parsed = parseBackupArgs(argv, { positional: 'required', flags: ['allow-remote'] });
  if (!parsed.ok) {
    return fail(out, parsed.error);
  }
  const { envFile, flags } = parsed.args;
  const archivePath = parsed.args.positional ?? '';

  const database = await databaseOf(envFile, ports);
  if (!database.ok) {
    return fail(out, database.error);
  }
  const { url, target } = database;

  if (!target.isLocal && flags['allow-remote'] !== true) {
    return fail(
      out,
      `${target.label} is not on this machine. Restoring drops every collection there that the archive holds and writes the archive's in its place; pass --allow-remote if that is what you mean.`
    );
  }

  const verified = await ports.verifyGzip(archivePath);
  if (!verified.ok) {
    return fail(out, `${archivePath} is not a readable gzip archive (${verified.error}).`);
  }

  out.info(
    `Restoring ${archivePath} into ${target.label} (from ${envFile}): each collection in the archive replaces the one there, and a collection the archive does not hold is left as it is`
  );

  const result = await ports.withToolConfig(url, (configPath) =>
    ports.runTool('mongorestore', restoreArgs({ configPath, archivePath }))
  );
  const failure = toolFailure('mongorestore', result);
  if (failure !== undefined) {
    return fail(out, failure);
  }

  out.info(`✔ Restore complete into ${target.label}`);

  return 0;
};

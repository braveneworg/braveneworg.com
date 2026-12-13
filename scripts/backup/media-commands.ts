/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * The two media commands, each one function from its arguments to an exit
 * code: `pnpm backup:media` and `pnpm restore:media`. Both act on the
 * production Blob store and no other. What a command refuses and the order
 * it works in are here, behind ports for everything it touches, so the spec
 * crosses the same interface the entry scripts do and nothing is listed or
 * uploaded to find out what a command would have done. The real ports are
 * `mediaPorts` in `media-ports.ts`.
 */
import {
  type CommandOutput,
  type LoadEnvResult,
  parseBackupArgs,
  productionBlobStore,
  resolveBackupDir,
  type StoreIdOfToken,
} from './cli';
import { type BackupMediaResult, restoreGuard, type RestoreMediaResult } from './media-archive';

const ENVIRONMENT = 'production';

/** Everything outside itself a media command touches. */
export interface MediaCommandPorts {
  /** The process environment with the named env file laid over it. */
  loadEnv: (envFile: string) => Promise<LoadEnvResult>;
  /** Reads the store id out of a read-write token. */
  storeIdOf: StoreIdOfToken;
  /** Lists the store, downloads every file and packs the archive. */
  backup: (options: { token: string; environment: string; backupDir: string; now: Date }) => Promise<BackupMediaResult>;
  /** Checks the archive against its manifest, then uploads. */
  restore: (options: { token: string; archivePath: string; overwrite: boolean }) => Promise<RestoreMediaResult>;
  homedir: string;
  now: Date;
  out: CommandOutput;
}

const fail = ({ error }: CommandOutput, message: string): number => {
  error(message);

  return 1;
};

type StoreResult = { ok: true; token: string; backupDir: string } | { ok: false; error: string };

/** The env file, and the production store its two variables name. An error names the file and never a value. */
const productionStoreOf = async (
  envFile: string,
  { loadEnv, storeIdOf, homedir }: MediaCommandPorts
): Promise<StoreResult> => {
  const loaded = await loadEnv(envFile);
  if (!loaded.ok) {
    return loaded;
  }

  const store = productionBlobStore(loaded.env, storeIdOf);

  return store.ok
    ? { ok: true, token: store.token, backupDir: resolveBackupDir(loaded.env, homedir) }
    : { ok: false, error: `${envFile}: ${store.error}` };
};

/**
 * `pnpm backup:media`: every file in the production Blob store, into
 * `BACKUP_DIR/media/media-production-<instant>.tar.gz` with a manifest. A
 * run with any failed download keeps what it got and exits 1.
 */
export const backupMediaStore = async (argv: readonly string[], ports: MediaCommandPorts): Promise<number> => {
  const { out } = ports;
  const parsed = parseBackupArgs(argv, { positional: 'none', flags: [] });
  if (!parsed.ok) {
    return fail(out, parsed.error);
  }
  const { envFile } = parsed.args;

  const store = await productionStoreOf(envFile, ports);
  if (!store.ok) {
    return fail(out, store.error);
  }

  out.info(`Backing up the ${ENVIRONMENT} media store (from ${envFile})`);

  const { archivePath, manifest } = await ports.backup({
    token: store.token,
    environment: ENVIRONMENT,
    backupDir: store.backupDir,
    now: ports.now,
  });

  if (!manifest.complete) {
    manifest.failures.forEach(({ pathname, error }) => {
      out.detail(`✖ ${pathname}: ${error}`);
    });

    return fail(
      out,
      `${manifest.failures.length} of ${manifest.files.length + manifest.failures.length} files failed; kept the rest as ${archivePath}`
    );
  }

  out.info(`✔ Backup complete: ${manifest.files.length} files in ${archivePath}`);

  return 0;
};

/**
 * `pnpm restore:media <archive>`: upload the files of one media archive into
 * the production Blob store. Files the store already has are skipped unless
 * `--overwrite` is passed, and overwriting also needs `--allow-production`.
 */
export const restoreMediaStore = async (argv: readonly string[], ports: MediaCommandPorts): Promise<number> => {
  const { out } = ports;
  const parsed = parseBackupArgs(argv, { positional: 'required', flags: ['overwrite', 'allow-production'] });
  if (!parsed.ok) {
    return fail(out, parsed.error);
  }
  const { envFile, flags } = parsed.args;
  const archivePath = parsed.args.positional ?? '';
  const overwrite = flags.overwrite === true;

  const store = await productionStoreOf(envFile, ports);
  if (!store.ok) {
    return fail(out, store.error);
  }

  if (restoreGuard({ overwrite, allowProduction: flags['allow-production'] === true }) === 'needs-allow-production') {
    return fail(
      out,
      'Overwriting files in the production store replaces what the live site serves. Pass --allow-production if that is what you mean.'
    );
  }

  out.info(
    `Restoring ${archivePath} into the production media store (from ${envFile})${overwrite ? ', overwriting' : ', skipping files it already has'}`
  );

  const result = await ports.restore({ token: store.token, archivePath, overwrite });
  if (!result.ok) {
    return fail(out, result.error);
  }

  out.info(`✔ Restore complete: ${result.uploaded} uploaded, ${result.skipped} skipped`);

  return 0;
};

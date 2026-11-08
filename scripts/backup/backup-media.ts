/**
 * Media backup: every file in the Blob store `VERCEL_ENV` selects, downloaded
 * by its public URL into `BACKUP_DIR/media/media-<environment>-<instant>.tar.gz`
 * with a manifest. A run with any failed download keeps what it got, named
 * `-incomplete`, and exits non-zero.
 *
 *   pnpm backup:media                               # the development store, from .env
 *   pnpm backup:media --env .env.production.local   # the production store
 */
import { homedir } from 'node:os';

import { blobToken } from '@/lib/blob-token';

import { vercelBlobClient } from './blob-client';
import { blobEnvironment, parseBackupArgs, resolveBackupDir } from './cli';
import { backupMedia } from './media-archive';
import { fail, info, loadScriptEnv } from './shell';

const main = async (): Promise<number> => {
  const parsed = parseBackupArgs(process.argv.slice(2), { positional: 'none', flags: [] });
  if (!parsed.ok) {
    return fail(parsed.error);
  }

  const loaded = await loadScriptEnv(parsed.args.envFile);
  if (!loaded.ok) {
    return fail(loaded.error);
  }

  const environment = blobEnvironment(loaded.env);
  const token = blobToken(loaded.env);
  if (!token) {
    return fail(
      `${parsed.args.envFile} holds no Blob token for the ${environment} store, so there is no store to back up.`
    );
  }

  info(`Backing up the ${environment} media store (from ${parsed.args.envFile})`);

  const { archivePath, manifest } = await backupMedia({
    client: vercelBlobClient,
    token,
    fetch,
    environment,
    backupDir: resolveBackupDir(loaded.env, homedir()),
    now: new Date(),
  });

  if (!manifest.complete) {
    manifest.failures.forEach(({ pathname, error }) => console.error(`  ✖ ${pathname}: ${error}`));

    return fail(
      `${manifest.failures.length} of ${manifest.files.length + manifest.failures.length} files failed; kept the rest as ${archivePath}`
    );
  }

  info(`✔ Backup complete: ${manifest.files.length} files in ${archivePath}`);

  return 0;
};

process.exitCode = await main();

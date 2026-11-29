/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Media backup: every file in the production Blob store, downloaded by its
 * public URL into `BACKUP_DIR/media/media-production-<instant>.tar.gz` with a
 * manifest. The env file supplies `BLOB_PROD_READ_WRITE_TOKEN` and
 * `BLOB_PROD_STORE_ID`; no other store is ever backed up. A run with any
 * failed download keeps what it got, named `-incomplete`, and exits non-zero.
 *
 *   pnpm backup:media                               # the two variables from .env
 *   pnpm backup:media --env .env.production.local   # or from another env file
 */
import { homedir } from 'node:os';

import { blobStoreId } from '@/lib/blob-origin';

import { vercelBlobClient } from './blob-client';
import { parseBackupArgs, productionBlobStore, resolveBackupDir } from './cli';
import { backupMedia } from './media-archive';
import { fail, info, loadScriptEnv } from './shell';

const ENVIRONMENT = 'production';

const main = async (): Promise<number> => {
  const parsed = parseBackupArgs(process.argv.slice(2), { positional: 'none', flags: [] });
  if (!parsed.ok) {
    return fail(parsed.error);
  }

  const loaded = await loadScriptEnv(parsed.args.envFile);
  if (!loaded.ok) {
    return fail(loaded.error);
  }

  const store = productionBlobStore(loaded.env, blobStoreId);
  if (!store.ok) {
    return fail(`${parsed.args.envFile}: ${store.error}`);
  }

  info(`Backing up the ${ENVIRONMENT} media store (from ${parsed.args.envFile})`);

  const { archivePath, manifest } = await backupMedia({
    client: vercelBlobClient,
    token: store.token,
    fetch,
    environment: ENVIRONMENT,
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

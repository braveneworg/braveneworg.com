/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Media restore: upload the files of one media archive into the production
 * Blob store. The env file supplies `BLOB_PROD_READ_WRITE_TOKEN` and
 * `BLOB_PROD_STORE_ID`; no other store is ever written to. Files the store
 * already has are skipped unless `--overwrite` is passed, and overwriting also
 * needs `--allow-production`.
 *
 *   pnpm restore:media <archive>                                  # add what production lacks, from .env
 *   pnpm restore:media --env .env.production.local <archive>      # the same, from another env file
 *   pnpm restore:media --overwrite --allow-production <archive>   # replace what the live site serves
 */
import { blobStoreId } from '@/lib/blob-origin';

import { vercelBlobClient } from './blob-client';
import { parseBackupArgs, productionBlobStore } from './cli';
import { restoreGuard, restoreMedia } from './media-archive';
import { fail, info, loadScriptEnv } from './shell';

const main = async (): Promise<number> => {
  const parsed = parseBackupArgs(process.argv.slice(2), {
    positional: 'required',
    flags: ['overwrite', 'allow-production'],
  });
  if (!parsed.ok) {
    return fail(parsed.error);
  }
  const archivePath = parsed.args.positional ?? '';
  const overwrite = parsed.args.flags.overwrite === true;

  const loaded = await loadScriptEnv(parsed.args.envFile);
  if (!loaded.ok) {
    return fail(loaded.error);
  }

  const store = productionBlobStore(loaded.env, blobStoreId);
  if (!store.ok) {
    return fail(`${parsed.args.envFile}: ${store.error}`);
  }

  const guard = restoreGuard({
    overwrite,
    allowProduction: parsed.args.flags['allow-production'] === true,
  });
  if (guard === 'needs-allow-production') {
    return fail(
      'Overwriting files in the production store replaces what the live site serves. Pass --allow-production if that is what you mean.'
    );
  }

  info(
    `Restoring ${archivePath} into the production media store (from ${parsed.args.envFile})${overwrite ? ', overwriting' : ', skipping files it already has'}`
  );

  const result = await restoreMedia({ client: vercelBlobClient, token: store.token, archivePath, overwrite });
  if (!result.ok) {
    return fail(result.error);
  }

  info(`✔ Restore complete: ${result.uploaded} uploaded, ${result.skipped} skipped`);

  return 0;
};

process.exitCode = await main();

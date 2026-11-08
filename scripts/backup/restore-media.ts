/**
 * Media restore: upload the files of one media archive into the Blob store
 * `VERCEL_ENV` selects. Files the store already has are skipped unless
 * `--overwrite` is passed, and overwriting the production store also needs
 * `--allow-production`.
 *
 *   pnpm restore:media <archive>                                  # the development store, from .env
 *   pnpm restore:media --env .env.production.local <archive>      # add what production lacks
 *   pnpm restore:media --env .env.production.local --overwrite --allow-production <archive>
 */
import { blobToken } from '@/lib/blob-token';

import { vercelBlobClient } from './blob-client';
import { blobEnvironment, parseBackupArgs } from './cli';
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

  const environment = blobEnvironment(loaded.env);
  const token = blobToken(loaded.env);
  if (!token) {
    return fail(
      `${parsed.args.envFile} holds no Blob token for the ${environment} store, so there is nowhere to restore to.`
    );
  }

  const guard = restoreGuard({
    environment,
    overwrite,
    allowProduction: parsed.args.flags['allow-production'] === true,
  });
  if (guard === 'needs-allow-production') {
    return fail(
      'Overwriting files in the production store replaces what the live site serves. Pass --allow-production if that is what you mean.'
    );
  }

  info(
    `Restoring ${archivePath} into the ${environment} media store (from ${parsed.args.envFile})${overwrite ? ', overwriting' : ', skipping files it already has'}`
  );

  const result = await restoreMedia({ client: vercelBlobClient, token, archivePath, overwrite });
  if (!result.ok) {
    return fail(result.error);
  }

  info(`✔ Restore complete: ${result.uploaded} uploaded, ${result.skipped} skipped`);

  return 0;
};

process.exitCode = await main();

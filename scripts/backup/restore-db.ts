/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Database restore: `mongorestore --drop` of one archive into whatever
 * `DATABASE_URL` names. Every collection the archive holds is dropped and
 * written again as the archive has it; a collection the archive does not
 * hold (one the site gained after the backup was taken) is left as it is.
 * A target that is not on this machine needs `--allow-remote`, because the
 * same env file that backs production up would otherwise restore over it.
 *
 *   pnpm restore:db ~/projects/braveneworg/backups/db/braveneworg-2026-11-08T14-05-33Z.archive.gz
 *   pnpm restore:db --env .env.production.local --allow-remote <archive>
 */
import { parseBackupArgs } from './cli';
import { restoreArgs, runTool, verifyGzip, withToolConfig } from './mongo-tools';
import { fail, info, loadDatabaseTarget } from './shell';

const main = async (): Promise<number> => {
  const parsed = parseBackupArgs(process.argv.slice(2), { positional: 'required', flags: ['allow-remote'] });
  if (!parsed.ok) {
    return fail(parsed.error);
  }
  const archivePath = parsed.args.positional ?? '';

  const loaded = await loadDatabaseTarget(parsed.args.envFile);
  if (!loaded.ok) {
    return fail(loaded.error);
  }
  const { url, target } = loaded;
  if (!target.isLocal && parsed.args.flags['allow-remote'] !== true) {
    return fail(
      `${target.label} is not on this machine. Restoring drops every collection there that the archive holds and writes the archive's in its place; pass --allow-remote if that is what you mean.`
    );
  }

  const verified = await verifyGzip(archivePath);
  if (!verified.ok) {
    return fail(`${archivePath} is not a readable gzip archive (${verified.error}).`);
  }

  info(
    `Restoring ${archivePath} into ${target.label} (from ${parsed.args.envFile}): each collection in the archive replaces the one there, and a collection the archive does not hold is left as it is`
  );

  const result = await withToolConfig(url, (configPath) =>
    runTool('mongorestore', restoreArgs({ configPath, archivePath }))
  );
  if (result.kind === 'missing') {
    return fail(`${result.message}. Install MongoDB Database Tools (brew install mongodb-database-tools).`);
  }
  if (result.status !== 0) {
    return fail(`mongorestore exited with status ${result.status}.`);
  }

  info(`✔ Restore complete into ${target.label}`);

  return 0;
};

process.exitCode = await main();

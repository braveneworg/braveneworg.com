/**
 * Database restore: `mongorestore --drop` of one archive into whatever
 * `DATABASE_URL` names. A target that is not on this machine needs
 * `--allow-remote`, because the same env file that backs production up would
 * otherwise restore over it.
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
      `${target.label} is not on this machine. Restoring drops every collection there first; pass --allow-remote if that is what you mean.`
    );
  }

  const verified = await verifyGzip(archivePath);
  if (!verified.ok) {
    return fail(`${archivePath} is not a readable gzip archive (${verified.error}).`);
  }

  info(`Restoring ${archivePath} into ${target.label} (from ${parsed.args.envFile}), dropping its collections first`);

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

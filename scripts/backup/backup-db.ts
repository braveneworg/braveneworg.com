/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Database backup: one gzipped `mongodump` archive of whatever `DATABASE_URL`
 * names, written to `BACKUP_DIR/db/<database>-<instant>.archive.gz` and read
 * back once to prove the gzip is whole. Nothing is ever deleted.
 *
 *   pnpm backup:db                               # reads .env
 *   pnpm backup:db --env .env.production.local   # another env file
 */
import { mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';

import { parseBackupArgs, resolveBackupDir, timestampSlug } from './cli';
import { dumpArgs, runTool, verifyGzip, withToolConfig } from './mongo-tools';
import { fail, info, loadDatabaseTarget } from './shell';

const main = async (): Promise<number> => {
  const parsed = parseBackupArgs(process.argv.slice(2), { positional: 'none', flags: [] });
  if (!parsed.ok) {
    return fail(parsed.error);
  }

  const loaded = await loadDatabaseTarget(parsed.args.envFile);
  if (!loaded.ok) {
    return fail(loaded.error);
  }
  const { env, url, target } = loaded;

  const dir = path.join(resolveBackupDir(env, homedir()), 'db');
  const archivePath = path.join(dir, `${target.database}-${timestampSlug(new Date())}.archive.gz`);
  await mkdir(dir, { recursive: true });

  info(`Backing up ${target.label} (from ${parsed.args.envFile}) to ${archivePath}`);

  const result = await withToolConfig(url, (configPath) => runTool('mongodump', dumpArgs({ configPath, archivePath })));
  if (result.kind === 'missing') {
    return fail(`${result.message}. Install MongoDB Database Tools (brew install mongodb-database-tools).`);
  }
  if (result.status !== 0) {
    return fail(`mongodump exited with status ${result.status}; the archive at ${archivePath} is not trustworthy.`);
  }

  const verified = await verifyGzip(archivePath);
  if (!verified.ok) {
    return fail(`The archive did not read back cleanly (${verified.error}); do not rely on ${archivePath}.`);
  }

  info(`✔ Backup complete: ${archivePath} (${verified.bytes} bytes uncompressed)`);

  return 0;
};

process.exitCode = await main();

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Database backup: one gzipped `mongodump` archive of whatever `DATABASE_URL`
 * names, written to `BACKUP_DIR/db/<database>-<instant>.archive.gz` and read
 * back once to prove the gzip is whole. Nothing is ever deleted. The command
 * is `backupDatabase` in `database-commands.ts`.
 *
 *   pnpm backup:db                               # reads .env
 *   pnpm backup:db --env .env.production.local   # another env file
 */
import { backupDatabase } from './database-commands';
import { databasePorts } from './shell';

process.exitCode = await backupDatabase(process.argv.slice(2), databasePorts());

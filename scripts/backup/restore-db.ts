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
 * The command is `restoreDatabase` in `database-commands.ts`.
 *
 *   pnpm restore:db ~/projects/braveneworg/backups/db/braveneworg-2026-11-08T14-05-33Z.archive.gz
 *   pnpm restore:db --env .env.production.local --allow-remote <archive>
 */
import { restoreDatabase } from './database-commands';
import { databasePorts } from './shell';

process.exitCode = await restoreDatabase(process.argv.slice(2), databasePorts());

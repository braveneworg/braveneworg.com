/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Media backup: every file in the production Blob store, downloaded by its
 * public URL into `BACKUP_DIR/media/media-production-<instant>.tar.gz` with a
 * manifest. The env file supplies `BLOB_PROD_READ_WRITE_TOKEN` and
 * `BLOB_PROD_STORE_ID`; no other store is ever backed up. A run with any
 * failed download keeps what it got, named `-incomplete`, and exits non-zero.
 * The command is `backupMediaStore` in `media-commands.ts`.
 *
 *   pnpm backup:media                               # the two variables from .env
 *   pnpm backup:media --env .env.production.local   # or from another env file
 */
import { backupMediaStore } from './media-commands';
import { mediaPorts } from './media-ports';

process.exitCode = await backupMediaStore(process.argv.slice(2), mediaPorts());

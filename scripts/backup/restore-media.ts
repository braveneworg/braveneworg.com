/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Media restore: upload the files of one media archive into the production
 * Blob store. The env file supplies `BLOB_PROD_READ_WRITE_TOKEN` and
 * `BLOB_PROD_STORE_ID`; no other store is ever written to. Files the store
 * already has are skipped unless `--overwrite` is passed, and overwriting also
 * needs `--allow-production`. The command is `restoreMediaStore` in
 * `media-commands.ts`.
 *
 *   pnpm restore:media <archive>                                  # add what production lacks, from .env
 *   pnpm restore:media --env .env.production.local <archive>      # the same, from another env file
 *   pnpm restore:media --overwrite --allow-production <archive>   # replace what the live site serves
 */
import { restoreMediaStore } from './media-commands';
import { mediaPorts } from './media-ports';

process.exitCode = await restoreMediaStore(process.argv.slice(2), mediaPorts());

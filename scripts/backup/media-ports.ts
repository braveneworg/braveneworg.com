/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * What `pnpm backup:media` and `pnpm restore:media` run against: the real
 * Blob SDK, the network and this machine, now. Kept apart from
 * `media-commands.ts` so its spec never imports the SDK, and from `shell.ts`
 * because the `@/` alias resolves from the working directory.
 */
import { homedir } from 'node:os';

import { blobStoreId } from '@/lib/blob-origin';

import { vercelBlobClient } from './blob-client';
import { backupMedia, restoreMedia } from './media-archive';
import type { MediaCommandPorts } from './media-commands';
import { loadScriptEnv, terminal } from './shell';

export const mediaPorts = (): MediaCommandPorts => ({
  loadEnv: loadScriptEnv,
  storeIdOf: blobStoreId,
  backup: (options) => backupMedia({ ...options, client: vercelBlobClient, fetch }),
  restore: (options) => restoreMedia({ ...options, client: vercelBlobClient }),
  homedir: homedir(),
  now: new Date(),
  out: terminal,
});

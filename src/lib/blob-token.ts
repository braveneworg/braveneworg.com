/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * An environment such as `process.env`. Not `NodeJS.ProcessEnv`, whose
 * required `NODE_ENV` a spec's literal would have to invent.
 */
interface BlobTokenEnv {
  readonly [name: string]: string | undefined;
}

/**
 * The Vercel Blob read-write token for the environment this runs in, by
 * `VERCEL_ENV`: `production`, `preview`, or `development` (also when unset, as
 * under `next dev` and in CI). An empty value counts as unset, and an unknown
 * environment gets no token rather than a guess; either way uploads fall back
 * to disk.
 *
 * Each store is connected to its one environment under a custom prefix, and
 * the prefixes differ in shape (`DEV_BLOB_`, `PREVIEW_BLOB_`, `BLOB_PROD_`).
 * These are the names Vercel injects for the stores as they are connected now:
 * renaming a store connection in Vercel means changing them here.
 */
export const blobToken = (env: BlobTokenEnv): string | undefined => {
  const tokens = new Map([
    ['development', env.DEV_BLOB_READ_WRITE_TOKEN],
    ['preview', env.PREVIEW_BLOB_READ_WRITE_TOKEN],
    ['production', env.BLOB_PROD_READ_WRITE_TOKEN],
  ]);

  // `||`, not `??`: an empty VERCEL_ENV or token is as good as none.
  return tokens.get(env.VERCEL_ENV || 'development') || undefined;
};

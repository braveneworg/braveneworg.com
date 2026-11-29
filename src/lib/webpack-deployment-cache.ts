/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** The two settings of webpack's `cache` option read here; the rest pass through. */
interface WebpackCacheOptions {
  readonly type?: string;
  readonly version?: string;
}

/** A webpack config as far as its build cache goes. */
export interface WebpackConfigWithCache {
  readonly cache?: boolean | WebpackCacheOptions;
}

/** The one cache type webpack writes to disk, and so the only one a later build can read. */
const PERSISTENT_CACHE = 'filesystem';

/**
 * The webpack config with its on-disk build cache keyed on the deployment id,
 * so no build reads what a build of another deployment cached.
 *
 * `next/font` writes `?dpl=<deployment id>` into every font URL of the
 * stylesheet. Webpack finds a cached module by its file and its loaders, not
 * by the options the loaders were given, and Next.js leaves the deployment id
 * out of the cache version. With the cache Vercel restores between builds, a
 * deployment therefore shipped the stylesheet of an earlier one: the page
 * preloaded each font under its own id while the stylesheet asked for it under
 * the old one, so the browser fetched every font twice and logged "preloaded
 * using link preload but not used".
 *
 * Without a deployment id (a local build, the dev server, CI) nothing in the
 * output depends on one, and the config comes back as it was given.
 */
export const keyCacheOnDeployment = <Config extends WebpackConfigWithCache>(
  config: Config,
  deploymentId: string | undefined
): Config => {
  const { cache } = config;

  if (!deploymentId || typeof cache !== 'object' || cache.type !== PERSISTENT_CACHE) {
    return config;
  }

  const version = cache.version ? `${cache.version}|${deploymentId}` : deploymentId;

  return { ...config, cache: { ...cache, version } };
};

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { keyCacheOnDeployment } from './webpack-deployment-cache';

// The shape Next.js hands the `webpack` hook for a production build.
const CONFIG = {
  mode: 'production',
  cache: { type: 'filesystem', version: 'next|16', cacheDirectory: '/app/.next/cache/webpack' },
} as const;

describe('keyCacheOnDeployment', () => {
  it('adds the deployment id to the cache version', () => {
    expect(keyCacheOnDeployment(CONFIG, 'dpl_one').cache).toMatchObject({ version: 'next|16|dpl_one' });
  });

  // The whole point: the build after this one must not read this one's cache.
  it('gives two deployments different cache versions', () => {
    expect(keyCacheOnDeployment(CONFIG, 'dpl_one').cache).not.toEqual(keyCacheOnDeployment(CONFIG, 'dpl_two').cache);
  });

  it('keys a cache that has no version of its own', () => {
    expect(keyCacheOnDeployment({ cache: { type: 'filesystem' } }, 'dpl_one').cache).toMatchObject({
      version: 'dpl_one',
    });
  });

  it('keeps the other cache settings', () => {
    expect(keyCacheOnDeployment(CONFIG, 'dpl_one').cache).toMatchObject({
      type: 'filesystem',
      cacheDirectory: '/app/.next/cache/webpack',
    });
  });

  it('keeps the rest of the webpack config', () => {
    expect(keyCacheOnDeployment(CONFIG, 'dpl_one')).toMatchObject({ mode: 'production' });
  });

  it('does not change the config it was given', () => {
    keyCacheOnDeployment(CONFIG, 'dpl_one');

    expect(CONFIG.cache.version).toBe('next|16');
  });

  // A local build, the dev server and CI have no deployment id, and nothing in
  // their output depends on one: the cache stays as reusable as Next.js made it.
  it.each([
    ['no deployment id', undefined],
    ['an empty deployment id', ''],
  ])('leaves the config alone with %s', (_label, deploymentId) => {
    expect(keyCacheOnDeployment(CONFIG, deploymentId)).toBe(CONFIG);
  });

  // Only the filesystem cache outlives a build, so only it can go stale.
  it.each([
    ['no cache setting', {}],
    ['the cache turned off', { cache: false }],
    ['the default cache', { cache: true }],
    ['a memory cache', { cache: { type: 'memory' } }],
  ])('leaves %s alone', (_label, config) => {
    expect(keyCacheOnDeployment(config, 'dpl_one')).toBe(config);
  });
});

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { createRequire } from 'node:module';
import * as path from 'node:path';

/**
 * `pnpm-workspace.yaml` lifts glob past the range Sentry's bundler plugin asks
 * for. The plugin hands glob's `Ignore` a partial path object, which glob
 * 15.0.16 and later refuse ("isDirectory is not a function"). Only a build with
 * `SENTRY_AUTH_TOKEN` runs that code, and only Vercel's production build has
 * one, so nothing but this spec fails before the deploy does.
 *
 * The filter is not exported, so it is loaded by its path beside the plugin's
 * public entry.
 */
type UploadFilter = (filePath: string) => boolean;

interface UploadFilterModule {
  createUploadFilter: (options: { sourcemaps: { assets: string[]; ignore: string[] } }) => UploadFilter;
}

const loadUploadFilter = (): UploadFilterModule => {
  const fromHere = createRequire(import.meta.url);
  const fromSentry = createRequire(fromHere.resolve('@sentry/nextjs/package.json'));
  const pluginCore = fromSentry.resolve('@sentry/bundler-plugins/core');

  return fromSentry(path.join(path.dirname(pluginCore), 'upload-filter.js')) as UploadFilterModule;
};

describe("Sentry's source map upload filter", () => {
  it.each([
    ['.next/static/chunks/page.js', true],
    ['.next/static/chunks/main-app.js', false],
    ['public/page.js', false],
  ])('decides whether to upload %s: %s', (filePath, expected) => {
    const isUploaded = loadUploadFilter().createUploadFilter({
      sourcemaps: { assets: ['.next/static/**'], ignore: ['.next/static/chunks/main-*'] },
    });

    expect(isUploaded(filePath)).toBe(expected);
  });
});

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { sentryBuildOptions } from './sentry-build';

const WITH_TOKEN = { SENTRY_AUTH_TOKEN: 'placeholder', SENTRY_ORG: 'brave-new-org', SENTRY_PROJECT: 'site' };

describe('sentryBuildOptions', () => {
  it('names the org and project to upload to', () => {
    expect(sentryBuildOptions(WITH_TOKEN)).toMatchObject({ org: 'brave-new-org', project: 'site' });
  });

  it('uploads source maps with the token', () => {
    expect(sentryBuildOptions(WITH_TOKEN)).toMatchObject({ authToken: 'placeholder', sourcemaps: { disable: false } });
  });

  it('uploads nothing without a token, as in the CI build', () => {
    expect(sentryBuildOptions({}).sourcemaps?.disable).toBe(true);
  });

  it('treats a blank token as none', () => {
    expect(sentryBuildOptions({ SENTRY_AUTH_TOKEN: '  ' }).sourcemaps?.disable).toBe(true);
  });

  it('never leaves a browser source map in the build, uploaded or not', () => {
    expect(sentryBuildOptions({}).sourcemaps?.deleteSourcemapsAfterUpload).toBe(true);
  });

  it('sends Sentry no telemetry about the build', () => {
    expect(sentryBuildOptions(WITH_TOKEN).telemetry).toBe(false);
  });

  it("leaves Next's own onRequestError to report server errors, with no wrapper around every route", () => {
    expect(sentryBuildOptions(WITH_TOKEN).webpack).toMatchObject({
      autoInstrumentServerFunctions: false,
      autoInstrumentMiddleware: false,
      autoInstrumentAppDirectory: false,
      automaticVercelMonitors: false,
    });
  });

  // On, it rewrote the bundled MongoDB driver and every page failed to build ("Cannot read properties of
  // undefined (reading 'CLUSTER_TIME_RECEIVED')"). It serves tracing, which the site does not send.
  it("leaves the server's bundled packages as they are", () => {
    expect(sentryBuildOptions(WITH_TOKEN).buildTimeInstrumentation).toBe(false);
  });

  it('leaves the SDK debug code and the replay iframe and shadow DOM recorders out of the bundle', () => {
    expect(sentryBuildOptions({}).bundleSizeOptimizations).toEqual({
      excludeDebugStatements: true,
      excludeReplayIframe: true,
      excludeReplayShadowDom: true,
    });
  });

  it('is quiet outside CI', () => {
    expect(sentryBuildOptions({}).silent).toBe(true);
  });

  it('prints the upload in CI', () => {
    expect(sentryBuildOptions({ CI: 'true' }).silent).toBe(false);
  });

  // A Sentry outage must not stop a deployment: the site ships, its traces stay minified.
  it('warns and lets the build go on when the upload fails', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    sentryBuildOptions(WITH_TOKEN).errorHandler?.(new Error('Sentry is down'));

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Sentry is down'));
  });
});

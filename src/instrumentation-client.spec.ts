/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

const { watch } = vi.hoisted(() => ({ watch: vi.fn() }));

vi.mock('@/lib/browser-sentry', () => ({ browserSentry: { watch } }));

describe('instrumentation-client', () => {
  it('starts watching for the moment to load Sentry', async () => {
    await import('./instrumentation-client');

    expect(watch).toHaveBeenCalledTimes(1);
  });
});

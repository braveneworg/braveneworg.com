/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { matchesPreviewSecret } from './preview-secret';

describe('matchesPreviewSecret', () => {
  beforeEach(() => {
    vi.stubEnv('PREVIEW_SECRET', 'the-real-preview-secret');
  });

  it('accepts the configured secret', () => {
    expect(matchesPreviewSecret('the-real-preview-secret')).toBe(true);
  });

  it.each(['the-real-preview-secreT', 'short', 'the-real-preview-secret-and-more', ''])('rejects %j', (candidate) => {
    expect(matchesPreviewSecret(candidate)).toBe(false);
  });

  // An unset secret must never mean "anything goes", including the empty string.
  it('rejects everything when no secret is configured', () => {
    vi.stubEnv('PREVIEW_SECRET', undefined);

    expect(matchesPreviewSecret('')).toBe(false);
  });
});

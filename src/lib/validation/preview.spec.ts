/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { previewParamsSchema } from './preview';

const VALID = { secret: 'test-secret', collection: 'pages', slug: 'home' };

describe('previewParamsSchema', () => {
  it('accepts a secret, a previewable collection and a slug', () => {
    expect(previewParamsSchema.safeParse(VALID).success).toBe(true);
  });

  it.each(['services', 'users', 'audit-requests'])('rejects the %s collection, which has no preview', (collection) => {
    expect(previewParamsSchema.safeParse({ ...VALID, collection }).success).toBe(false);
  });

  // The slug ends up in a redirect. Anything but slug characters could turn
  // `/work/<slug>` into a different path or another site (`//evil.example`).
  it.each(['/evil.example', '../admin', 'Home', 'home?x=1', ''])('rejects the slug %j', (slug) => {
    expect(previewParamsSchema.safeParse({ ...VALID, slug }).success).toBe(false);
  });

  it('rejects a request with no secret', () => {
    expect(previewParamsSchema.safeParse({ collection: 'pages', slug: 'home' }).success).toBe(false);
  });
});

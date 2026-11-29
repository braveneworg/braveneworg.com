/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import {
  TURNSTILE_HOST,
  TURNSTILE_SCRIPT_SRC,
  TURNSTILE_TOKEN_FIELD,
  TURNSTILE_VERIFY_URL,
  turnstileSiteKey,
} from './turnstile';

describe('Turnstile facts', () => {
  // The CSP, the widget script and the verify call must all name the same
  // origin, or one of them silently stops working.
  it('loads the widget and verifies tokens on the one Cloudflare host', () => {
    expect([TURNSTILE_SCRIPT_SRC.startsWith(TURNSTILE_HOST), TURNSTILE_VERIFY_URL.startsWith(TURNSTILE_HOST)]).toEqual([
      true,
      true,
    ]);
  });

  it('renders the widget explicitly, so it also appears after a client-side navigation', () => {
    expect(TURNSTILE_SCRIPT_SRC).toBe('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');
  });

  it('names the hidden field the widget writes its token into', () => {
    expect(TURNSTILE_TOKEN_FIELD).toBe('turnstileToken');
  });
});

describe('turnstileSiteKey', () => {
  it('is the public site key', () => {
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '1x00000000000000000000AA');

    expect(turnstileSiteKey()).toBe('1x00000000000000000000AA');
  });

  // The widget is never the reason a page fails to render.
  it('is empty when the key is not configured', () => {
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', undefined);

    expect(turnstileSiteKey()).toBe('');
  });
});

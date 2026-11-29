/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Everything the site knows about Cloudflare Turnstile that more than one
 * module needs: the host the CSP allows, the script the widget loads, the
 * field the widget writes its token into, and the public site key. The
 * server-side verification lives in `TurnstileService`.
 */
export const TURNSTILE_HOST = 'https://challenges.cloudflare.com';

/** Explicit rendering, so the widget also appears after a client-side navigation. */
export const TURNSTILE_SCRIPT_SRC = `${TURNSTILE_HOST}/turnstile/v0/api.js?render=explicit`;

export const TURNSTILE_VERIFY_URL = `${TURNSTILE_HOST}/turnstile/v0/siteverify`;

/** The hidden input the widget fills, and the field every form schema reads the token from. */
export const TURNSTILE_TOKEN_FIELD = 'turnstileToken';

/** The public site key, or `''`: a missing key leaves the widget out, never breaks the page. */
export const turnstileSiteKey = (): string => process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

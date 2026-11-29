/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { z } from 'zod';

import { clientIp } from '@/lib/client-ip';
import { TURNSTILE_VERIFY_URL } from '@/lib/turnstile';

// Only the field we act on; Cloudflare's response is external input.
const siteverifyResponseSchema = z.object({ success: z.boolean() });

/**
 * Checks a Turnstile token with Cloudflare. Fails closed: no secret, an error
 * status, an unexpected body or an unreachable API all mean "not verified".
 */
const verify = async (token: string, ip: string): Promise<boolean> => {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  if (!secret) {
    return false;
  }

  const body = new URLSearchParams({ secret, response: token });

  if (ip !== 'unknown') {
    body.set('remoteip', ip);
  }

  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, { method: 'POST', body });

    if (!response.ok) {
      return false;
    }

    const result = siteverifyResponseSchema.safeParse(await response.json());

    return result.success && result.data.success;
  } catch {
    return false;
  }
};

/**
 * Whether a submission is Verified: the token it carried, checked against the
 * address the request came from. No token is "no" without a call to
 * Cloudflare; `verify` already fails closed on everything else.
 */
const verifySubmission = (token: string | undefined, requestHeaders: Headers): Promise<boolean> => {
  const trimmed = token?.trim();

  return trimmed ? verify(trimmed, clientIp(requestHeaders)) : Promise.resolve(false);
};

export const TurnstileService = { verify, verifySubmission };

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
 * Cloudflare, and anything that goes wrong is "no" as well.
 */
const verifySubmission = async (token: string | undefined, requestHeaders: Headers): Promise<boolean> => {
  const trimmed = token?.trim();

  if (!trimmed) {
    return false;
  }

  try {
    return await verify(trimmed, clientIp(requestHeaders));
  } catch {
    return false;
  }
};

export const TurnstileService = { verify, verifySubmission };

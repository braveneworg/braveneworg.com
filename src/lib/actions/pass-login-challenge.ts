'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { clientIp } from '@/lib/client-ip';
import {
  ADMIN_LOGIN_PATH,
  issueLoginPass,
  LOGIN_CHALLENGE_COOKIE,
  LOGIN_CHALLENGE_FAILED_PATH,
  LOGIN_CHALLENGE_TTL_SECONDS,
} from '@/lib/login-challenge';
import { TurnstileService } from '@/lib/services/TurnstileService';
import { loginChallengeSchema } from '@/lib/validation/login-challenge';

/** Cloudflare's verdict on the form's token; anything that goes wrong counts as "no". */
const verify = async (formData: FormData): Promise<boolean> => {
  const parsed = loginChallengeSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return false;
  }

  try {
    return await TurnstileService.verify(parsed.data.turnstileToken, clientIp(await headers()));
  } catch {
    return false;
  }
};

/**
 * The challenge form posts here. A token Cloudflare accepts earns a signed,
 * short-lived pass and a redirect to the admin login; anything else goes to
 * the failed page. The pass is httpOnly and SameSite=Lax: the redirect to the
 * login page carries it, no script can read it, and it dies in ten minutes.
 */
export const passLoginChallenge = async (formData: FormData): Promise<void> => {
  const grant = (await verify(formData)) ? issueLoginPass() : null;

  if (grant === null) {
    return redirect(LOGIN_CHALLENGE_FAILED_PATH);
  }

  (await cookies()).set({
    name: LOGIN_CHALLENGE_COOKIE,
    value: grant,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: LOGIN_CHALLENGE_TTL_SECONDS,
  });

  return redirect(ADMIN_LOGIN_PATH);
};

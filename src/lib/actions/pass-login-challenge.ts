/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';

import {
  ADMIN_LOGIN_PATH,
  issueLoginPass,
  LOGIN_CHALLENGE_COOKIE,
  LOGIN_CHALLENGE_FAILED_PATH,
  LOGIN_CHALLENGE_TTL_SECONDS,
} from '@/lib/login-challenge';
import { TurnstileService } from '@/lib/services/TurnstileService';
import { loginChallengeSchema } from '@/lib/validation/login-challenge';

/** Cloudflare's verdict on the form's token; a form without one is "no" outright. */
const verify = async (formData: FormData): Promise<boolean> => {
  const parsed = loginChallengeSchema.safeParse(Object.fromEntries(formData));

  return parsed.success && TurnstileService.verifySubmission(parsed.data.turnstileToken, await headers());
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

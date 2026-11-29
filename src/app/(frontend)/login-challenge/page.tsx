/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';

import type { Metadata } from 'next';

import { LoginChallengeForm } from '@/components/login-challenge/login-challenge-form';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { ADMIN_LOGIN_PATH, isValidLoginPass, LOGIN_CHALLENGE_COOKIE } from '@/lib/login-challenge';
import { getNonce } from '@/lib/nonce';
import { turnstileSiteKey } from '@/lib/turnstile';

export const metadata: Metadata = {
  title: 'Before you log in',
  robots: { index: false, follow: false },
};

/**
 * The gate in front of the admin login. The proxy sends `/admin/login` here
 * until the visitor holds a pass; a visitor who already holds one goes
 * straight back.
 */
export default async function LoginChallengePage() {
  // Per request by nature (it reads a cookie), and the pass check reads the
  // clock, which Cache Components refuses during a prerender.
  await connection();
  const [cookieStore, nonce] = await Promise.all([cookies(), getNonce()]);

  if (isValidLoginPass(cookieStore.get(LOGIN_CHALLENGE_COOKIE)?.value)) {
    redirect(ADMIN_LOGIN_PATH);
  }

  return (
    <>
      <section className="bg-ink text-white">
        <Container className="pt-9 pb-8 md:pt-14 md:pb-18">
          <Heading level={1} size="display" className="text-white">
            Before you log in
          </Heading>
          <Text size="lead" className="text-ink-soft mt-4 md:mt-5 md:max-w-[48ch]">
            One quick check that you&apos;re a person, then the admin login.
          </Text>
        </Container>
      </section>
      <Container className="pt-9 md:pt-18">
        <LoginChallengeForm siteKey={turnstileSiteKey()} nonce={nonce} />
      </Container>
    </>
  );
}

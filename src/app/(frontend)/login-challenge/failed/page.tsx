/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Metadata } from 'next';

import { LoginChallengeFailed } from '@/components/login-challenge/login-challenge-failed';

export const metadata: Metadata = {
  title: 'Never gonna give you up',
  robots: { index: false, follow: false },
};

/** Where a failed login challenge lands. */
export default function LoginChallengeFailedPage() {
  return <LoginChallengeFailed />;
}

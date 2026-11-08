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

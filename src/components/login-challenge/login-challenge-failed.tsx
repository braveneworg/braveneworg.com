/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { ADMIN_LOGIN_PATH } from '@/lib/login-challenge';

/**
 * The official video, embedded from YouTube's cookie-free host. The site never
 * hosts the file (it is not ours to host); the player and the browser cache
 * keep it from downloading again on every visit.
 */
export const NEVER_GONNA_GIVE_YOU_UP =
  'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&playsinline=1';

/** Where a failed challenge lands: the way back first, then the video. */
export const LoginChallengeFailed = () => (
  <Container className="flex flex-col items-start gap-6 pt-9 md:pt-18">
    <Button href={ADMIN_LOGIN_PATH} variant="secondary">
      Try logging in again
    </Button>
    <Heading level={1} size="xl">
      That didn&apos;t check out.
    </Heading>
    <Text tone="muted" className="max-w-2xl">
      The captcha didn&apos;t pass. Here&apos;s something to watch while you think it over.
    </Text>
    <iframe
      src={NEVER_GONNA_GIVE_YOU_UP}
      title="Rick Astley, Never Gonna Give You Up (official video)"
      allow="autoplay; encrypted-media; picture-in-picture"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      className="aspect-video w-full max-w-3xl rounded-lg border-0"
    />
  </Container>
);

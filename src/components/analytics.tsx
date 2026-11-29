/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Analytics as VercelAnalytics } from '@vercel/analytics/next';

import { HIDE_ANSWERED_BANNER_SCRIPT } from '@/lib/analytics-consent';
import { googleAnalyticsId } from '@/lib/google-analytics';

import { GoogleAnalytics } from './google-analytics';

interface AnalyticsProps {
  /** The request's CSP nonce, for the Google tag's scripts. */
  nonce?: string;
}

/**
 * The site's analytics, both off by default: no third-party request unless
 * the owner turns one on. Vercel Analytics, which sets no cookie, runs when
 * `NEXT_PUBLIC_ANALYTICS` is exactly `vercel`. Google Analytics runs when
 * `NEXT_PUBLIC_GA_MEASUREMENT_ID` holds a measurement ID, and then only for
 * a visitor who allows it: this is also what puts the consent banner on the
 * page. The banner is in the server's HTML for every visitor, and the script
 * straight after it hides it, before the first paint, from one who has
 * already answered (`hideAnsweredBanner`).
 */
export const Analytics = ({ nonce }: AnalyticsProps) => {
  const googleId = googleAnalyticsId();

  return (
    <>
      {process.env.NEXT_PUBLIC_ANALYTICS === 'vercel' ? <VercelAnalytics /> : null}
      {googleId ? (
        <>
          <GoogleAnalytics id={googleId} nonce={nonce} />
          <script nonce={nonce} dangerouslySetInnerHTML={{ __html: HIDE_ANSWERED_BANNER_SCRIPT }} />
        </>
      ) : null}
    </>
  );
};

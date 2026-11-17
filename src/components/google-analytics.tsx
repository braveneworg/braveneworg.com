'use client';

import { useEffect } from 'react';

import Script from 'next/script';

import { ConsentBanner } from '@/components/layout/consent-banner';
import { useAnalyticsConsent } from '@/hooks/useAnalyticsConsent';
import {
  expiredGoogleAnalyticsCookies,
  GOOGLE_TAG_BOOTSTRAP,
  googleAnalyticsDisableFlag,
  googleTagSrc,
} from '@/lib/google-analytics';

type Gtag = (command: 'consent', action: 'update', consent: { analytics_storage: 'granted' | 'denied' }) => void;

/** The function Google's snippet defines, once the tag has been started on this page. */
const gtag = (): Gtag | undefined => Reflect.get(globalThis, 'gtag') as Gtag | undefined;

interface GoogleAnalyticsProps {
  /** The GA4 measurement ID. */
  id: string;
  /** The request's CSP nonce, so the snippet may run and the tag may load. */
  nonce?: string;
}

/**
 * Google Analytics, only for a visitor who allowed it. Until there is a yes,
 * nothing is requested from Google and no cookie is set: the page shows the
 * question and waits (Google's "basic" consent mode). The answer is kept in
 * the browser, so a later visit loads the tag or stays quiet without asking.
 *
 * A visitor can change the answer from the footer. A script cannot be
 * unloaded from a page that is already open, and the tag holds events it has
 * not sent yet: tried against a real tag, one recorded before the no went
 * out seconds after it, whatever the tag had been told. So a no on a page
 * that has the tag switches it off (Google's `ga-disable-<id>` property and
 * its consent command), removes its cookies, and loads the page again, which
 * brings no tag at all.
 */
export const GoogleAnalytics = ({ id, nonce }: GoogleAnalyticsProps) => {
  const { choice, reopened, isAsking, choose, dismiss } = useAnalyticsConsent();

  // Runs after the scripts below have mounted, so on a first yes the snippet
  // has already defined `gtag`. On a refusal with no tag on the page there is
  // no `gtag`: only the switch and any cookies left from an earlier yes are
  // dealt with, and the page stays as it is.
  useEffect(() => {
    if (choice !== 'granted' && choice !== 'denied') {
      return;
    }

    const tag = gtag();

    Reflect.set(globalThis, googleAnalyticsDisableFlag(id), choice === 'denied');
    tag?.('consent', 'update', { analytics_storage: choice });

    if (choice === 'denied') {
      expiredGoogleAnalyticsCookies(document.cookie, globalThis.location.hostname).forEach((expired) => {
        document.cookie = expired;
      });

      if (tag) {
        globalThis.location.reload();
      }
    }
  }, [choice, id]);

  return (
    <>
      {isAsking ? <ConsentBanner reopened={reopened} onChoose={choose} onDismiss={dismiss} /> : null}
      {choice === 'granted' ? (
        <>
          <Script id="google-tag-bootstrap" strategy="afterInteractive" nonce={nonce}>
            {GOOGLE_TAG_BOOTSTRAP}
          </Script>
          <Script src={googleTagSrc(id)} strategy="afterInteractive" nonce={nonce} />
        </>
      ) : null}
    </>
  );
};

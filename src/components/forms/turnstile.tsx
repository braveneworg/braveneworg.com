'use client';

import { useEffect, useRef } from 'react';

import Script from 'next/script';

interface TurnstileApi {
  render: (container: HTMLElement, options: { sitekey: string; 'response-field-name': string }) => string;
  remove: (widgetId: string) => void;
}

const turnstileApi = (): TurnstileApi | undefined => Reflect.get(globalThis, 'turnstile') as TurnstileApi | undefined;

interface TurnstileProps {
  siteKey: string;
  /** The request's CSP nonce, so the script is allowed to load. */
  nonce?: string;
}

/**
 * Cloudflare Turnstile's managed widget, with no npm dependency. Explicit
 * rendering, so the widget also appears after a client-side navigation. It
 * writes its token into a hidden `turnstileToken` input inside the form.
 */
export const Turnstile = ({ siteKey, nonce }: TurnstileProps) => {
  const slot = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  const renderWidget = (): void => {
    const api = turnstileApi();

    if (api && slot.current && widgetId.current === null) {
      widgetId.current = api.render(slot.current, { sitekey: siteKey, 'response-field-name': 'turnstileToken' });
    }
  };

  useEffect(
    () => () => {
      if (widgetId.current !== null) {
        turnstileApi()?.remove(widgetId.current);
        widgetId.current = null;
      }
    },
    []
  );

  return (
    <>
      <div ref={slot} />
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        nonce={nonce}
        onReady={renderWidget}
      />
    </>
  );
};

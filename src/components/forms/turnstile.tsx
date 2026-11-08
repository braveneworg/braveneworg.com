'use client';

import { useEffect, useRef } from 'react';

import Script from 'next/script';

import { TURNSTILE_SCRIPT_SRC, TURNSTILE_TOKEN_FIELD } from '@/lib/turnstile';

interface TurnstileRenderOptions {
  sitekey: string;
  'response-field-name': string;
  /** Called with the token once the widget passes. */
  callback?: () => void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  remove: (widgetId: string) => void;
}

const turnstileApi = (): TurnstileApi | undefined => Reflect.get(globalThis, 'turnstile') as TurnstileApi | undefined;

interface TurnstileProps {
  siteKey: string;
  /** The request's CSP nonce, so the script is allowed to load. */
  nonce?: string;
  /** Submit the enclosing form as soon as the widget passes, for a form with nothing else to fill in. */
  submitOnSuccess?: boolean;
}

/**
 * Cloudflare Turnstile's managed widget, with no npm dependency. Explicit
 * rendering, so the widget also appears after a client-side navigation. It
 * writes its token into a hidden input inside the form, named `TURNSTILE_TOKEN_FIELD`.
 */
export const Turnstile = ({ siteKey, nonce, submitOnSuccess = false }: TurnstileProps) => {
  const slot = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  const renderWidget = (): void => {
    const api = turnstileApi();

    if (api && slot.current && widgetId.current === null) {
      const form = slot.current.closest('form');
      const callback = submitOnSuccess && form ? () => form.requestSubmit() : undefined;

      widgetId.current = api.render(slot.current, {
        sitekey: siteKey,
        'response-field-name': TURNSTILE_TOKEN_FIELD,
        ...(callback ? { callback } : {}),
      });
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
      <Script src={TURNSTILE_SCRIPT_SRC} strategy="afterInteractive" nonce={nonce} onReady={renderWidget} />
    </>
  );
};

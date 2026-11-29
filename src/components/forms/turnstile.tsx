/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
  /** Clears the token and runs the challenge again. */
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

const turnstileApi = (): TurnstileApi | undefined => Reflect.get(globalThis, 'turnstile') as TurnstileApi | undefined;

interface TurnstileProps {
  siteKey: string;
  /** The request's CSP nonce, so the script is allowed to load. */
  nonce?: string;
  /** Submit the enclosing form as soon as the widget passes, for a form with nothing else to fill in. */
  submitOnSuccess?: boolean;
  /**
   * What the form's action last answered. Cloudflare redeems a token once, so
   * the token an answered submission carried is spent: each new answer makes
   * the widget fetch a fresh one, and a retry is judged on its own token.
   */
  resetOn?: unknown;
}

/**
 * Cloudflare Turnstile's managed widget, with no npm dependency. Explicit
 * rendering, so the widget also appears after a client-side navigation. It
 * writes its token into a hidden input inside the form, named `TURNSTILE_TOKEN_FIELD`,
 * and replaces that token whenever `resetOn` changes.
 */
export const Turnstile = ({ siteKey, nonce, submitOnSuccess = false, resetOn }: TurnstileProps) => {
  const slot = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const answered = useRef(resetOn);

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

  // Compared with the last answer seen, not run on every effect: the first
  // render has no answer yet, and development runs each effect twice.
  useEffect(() => {
    if (answered.current === resetOn) {
      return;
    }

    answered.current = resetOn;

    if (widgetId.current !== null) {
      turnstileApi()?.reset(widgetId.current);
    }
  }, [resetOn]);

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

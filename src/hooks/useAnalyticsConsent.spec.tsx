/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { ANALYTICS_CONSENT_KEY, closeConsentSettings, openConsentSettings } from '@/lib/analytics-consent';

import { useAnalyticsConsent } from './useAnalyticsConsent';

const Probe = () => {
  const { choice, isAsking } = useAnalyticsConsent();

  return <output>{`${choice} ${String(isAsking)}`}</output>;
};

describe('useAnalyticsConsent', () => {
  beforeEach(() => {
    localStorage.clear();
    act(() => closeConsentSettings());
  });

  // The server cannot read the browser's storage. It asks all the same, so
  // the question is in the first paint and not a late arrival; a script
  // hides it from a visitor who answered before anything is drawn
  // (`hideAnsweredBanner`), and the browser decides after hydration.
  it('is pending on the server, and asks', () => {
    expect(renderToString(<Probe />)).toContain('pending true');
  });

  it('asks a visitor who has not answered', () => {
    const { result } = renderHook(() => useAnalyticsConsent());

    expect([result.current.choice, result.current.isAsking, result.current.reopened]).toEqual(['unset', true, false]);
  });

  it.each(['granted', 'denied'] as const)('does not ask a visitor who answered "%s"', (choice) => {
    localStorage.setItem(ANALYTICS_CONSENT_KEY, choice);

    const { result } = renderHook(() => useAnalyticsConsent());

    expect([result.current.choice, result.current.isAsking]).toEqual([choice, false]);
  });

  it('records an answer and stops asking', () => {
    const { result } = renderHook(() => useAnalyticsConsent());

    act(() => result.current.choose('granted'));

    expect([result.current.choice, result.current.isAsking, localStorage.getItem(ANALYTICS_CONSENT_KEY)]).toEqual([
      'granted',
      false,
      'granted',
    ]);
  });

  it('asks again when the visitor opens the settings, keeping the earlier answer until a new one', () => {
    localStorage.setItem(ANALYTICS_CONSENT_KEY, 'granted');
    const { result } = renderHook(() => useAnalyticsConsent());

    act(() => openConsentSettings());

    expect([result.current.choice, result.current.isAsking, result.current.reopened]).toEqual(['granted', true, true]);
  });

  it('stops asking when the settings are dismissed', () => {
    localStorage.setItem(ANALYTICS_CONSENT_KEY, 'denied');
    const { result } = renderHook(() => useAnalyticsConsent());
    act(() => openConsentSettings());

    act(() => result.current.dismiss());

    expect([result.current.choice, result.current.isAsking]).toEqual(['denied', false]);
  });
});

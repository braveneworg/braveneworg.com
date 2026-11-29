/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { useSyncExternalStore } from 'react';

import {
  type AnalyticsChoice,
  chooseAnalytics,
  closeConsentSettings,
  consentSettingsOpen,
  type StoredAnalyticsChoice,
  storedAnalyticsChoice,
  subscribeToAnalyticsConsent,
} from '@/lib/analytics-consent';

/** `pending`: rendered on the server, or not yet hydrated, where the browser's storage cannot be read. */
export type AnalyticsConsentStatus = StoredAnalyticsChoice | 'pending';

export interface AnalyticsConsent {
  choice: AnalyticsConsentStatus;
  /** The visitor opened the question again from "Cookie settings". */
  reopened: boolean;
  /**
   * Show the question: there is no answer yet, the visitor asked to change
   * it, or the answer cannot be read yet. The server asks everyone, so the
   * question is in the first paint, and `hideAnsweredBanner` hides it before
   * that paint from a visitor who answered.
   */
  isAsking: boolean;
  choose: (choice: AnalyticsChoice) => void;
  /** Put a reopened question away, leaving the earlier answer. */
  dismiss: () => void;
}

const pending = (): AnalyticsConsentStatus => 'pending';
const closed = (): boolean => false;

/**
 * The visitor's answer about analytics, read from the browser after
 * hydration and kept in step with the banner, the footer's "Cookie settings"
 * and any other tab.
 */
export const useAnalyticsConsent = (): AnalyticsConsent => {
  const choice = useSyncExternalStore<AnalyticsConsentStatus>(
    subscribeToAnalyticsConsent,
    storedAnalyticsChoice,
    pending
  );
  const reopened = useSyncExternalStore(subscribeToAnalyticsConsent, consentSettingsOpen, closed);

  return {
    choice,
    reopened,
    isAsking: choice === 'pending' || choice === 'unset' || reopened,
    choose: chooseAnalytics,
    dismiss: closeConsentSettings,
  };
};

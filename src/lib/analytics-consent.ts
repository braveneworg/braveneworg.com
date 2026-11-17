/**
 * The visitor's answer to "may we use Google Analytics?", kept in the
 * browser's own storage and nowhere else: the server never sees it and no
 * cookie carries it. One store for the banner that asks, the tag that waits
 * on the answer, and the footer's "Cookie settings", which asks again.
 */
export const ANALYTICS_CONSENT_KEY = 'analytics-consent';

export type AnalyticsChoice = 'granted' | 'denied';

/** `unset`: the visitor has not answered yet. */
export type StoredAnalyticsChoice = AnalyticsChoice | 'unset';

const listeners = new Set<() => void>();

/** The visitor asked to see the question again; not kept past the page. */
let settingsOpen = false;

const notify = (): void => listeners.forEach((listener) => listener());

const isChoice = (value: string | null): value is AnalyticsChoice => value === 'granted' || value === 'denied';

/**
 * What the visitor answered. A browser that blocks site data throws on any
 * use of storage; an answer could not be kept there, so it reads as a
 * refusal: the visitor is not asked on every page, and nothing is loaded.
 */
export const storedAnalyticsChoice = (): StoredAnalyticsChoice => {
  try {
    const value = globalThis.localStorage.getItem(ANALYTICS_CONSENT_KEY);

    return isChoice(value) ? value : 'unset';
  } catch {
    return 'denied';
  }
};

export const consentSettingsOpen = (): boolean => settingsOpen;

/** Records the answer and puts the question away. */
export const chooseAnalytics = (choice: AnalyticsChoice): void => {
  try {
    globalThis.localStorage.setItem(ANALYTICS_CONSENT_KEY, choice);
  } catch {
    // Storage is full or blocked: the answer cannot be kept, and reads say so.
  }

  settingsOpen = false;
  notify();
};

/** Shows the question again, for a visitor who wants to change the answer. */
export const openConsentSettings = (): void => {
  settingsOpen = true;
  notify();
};

/** Puts the question away without an answer, leaving the earlier one. */
export const closeConsentSettings = (): void => {
  settingsOpen = false;
  notify();
};

/** For `useSyncExternalStore`: answers and settings from this tab, and answers from any other. */
export const subscribeToAnalyticsConsent = (listener: () => void): (() => void) => {
  listeners.add(listener);
  globalThis.addEventListener('storage', listener);

  return () => {
    listeners.delete(listener);
    globalThis.removeEventListener('storage', listener);
  };
};

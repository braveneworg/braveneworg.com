/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment jsdom
import {
  ANALYTICS_CONSENT_KEY,
  chooseAnalytics,
  closeConsentSettings,
  CONSENT_BANNER_SELECTOR,
  consentSettingsOpen,
  HIDE_ANSWERED_BANNER_SCRIPT,
  hideAnsweredBanner,
  openConsentSettings,
  storedAnalyticsChoice,
  subscribeToAnalyticsConsent,
} from './analytics-consent';

describe('the analytics consent store', () => {
  beforeEach(() => {
    localStorage.clear();
    closeConsentSettings();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('has no choice for a visitor who was never asked', () => {
    expect(storedAnalyticsChoice()).toBe('unset');
  });

  it.each(['granted', 'denied'] as const)('remembers "%s" in the browser', (choice) => {
    chooseAnalytics(choice);

    expect([storedAnalyticsChoice(), localStorage.getItem(ANALYTICS_CONSENT_KEY)]).toEqual([choice, choice]);
  });

  // Anything but the two answers is no answer: the visitor is asked again.
  it('reads a value it did not write as no choice', () => {
    localStorage.setItem(ANALYTICS_CONSENT_KEY, 'yes');

    expect(storedAnalyticsChoice()).toBe('unset');
  });

  // A browser set to block site data throws on any use of storage. An answer
  // could not be kept, so the visitor is not asked and nothing is loaded.
  it('reads blocked storage as a refusal', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    });

    expect(storedAnalyticsChoice()).toBe('denied');
  });

  it('does not throw when the answer cannot be written', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    });

    expect(() => chooseAnalytics('granted')).not.toThrow();
  });

  it('opens the settings when asked', () => {
    openConsentSettings();

    expect(consentSettingsOpen()).toBe(true);
  });

  it('closes the settings once an answer is given', () => {
    openConsentSettings();
    chooseAnalytics('denied');

    expect(consentSettingsOpen()).toBe(false);
  });

  it('closes the settings without an answer, leaving the earlier one', () => {
    chooseAnalytics('granted');
    openConsentSettings();
    closeConsentSettings();

    expect([consentSettingsOpen(), storedAnalyticsChoice()]).toEqual([false, 'granted']);
  });

  it('tells its subscribers about an answer and about the settings opening and closing', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToAnalyticsConsent(listener);

    openConsentSettings();
    closeConsentSettings();
    chooseAnalytics('granted');
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(3);
  });

  // An answer given in one tab reaches the others through the storage event.
  it('tells its subscribers about an answer given in another tab', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToAnalyticsConsent(listener);

    globalThis.dispatchEvent(new StorageEvent('storage', { key: ANALYTICS_CONSENT_KEY, newValue: 'denied' }));
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('stops telling a subscriber that has left', () => {
    const listener = vi.fn();

    subscribeToAnalyticsConsent(listener)();
    chooseAnalytics('granted');
    globalThis.dispatchEvent(new StorageEvent('storage', { key: ANALYTICS_CONSENT_KEY }));

    expect(listener).not.toHaveBeenCalled();
  });
});

// The server cannot read the answer, so it sends the question to everyone
// and this runs in the page before the first paint.
describe('hiding the question from a visitor who answered', () => {
  const serverBanner = (): HTMLElement => {
    document.body.innerHTML = '<section data-consent-banner></section>';

    return document.body.querySelector<HTMLElement>(CONSENT_BANNER_SELECTOR) ?? document.body;
  };

  /** Runs the text the page is sent, as the browser does on reaching the script. */
  const runScript = (): void => {
    const script = document.createElement('script');

    script.textContent = HIDE_ANSWERED_BANNER_SCRIPT;
    document.body.append(script);
  };

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('leaves the question for a visitor who has not answered', () => {
    const banner = serverBanner();

    hideAnsweredBanner(ANALYTICS_CONSENT_KEY, CONSENT_BANNER_SELECTOR);

    expect(banner.hidden).toBe(false);
  });

  it.each(['granted', 'denied'] as const)('hides it from a visitor who answered "%s"', (choice) => {
    localStorage.setItem(ANALYTICS_CONSENT_KEY, choice);
    const banner = serverBanner();

    hideAnsweredBanner(ANALYTICS_CONSENT_KEY, CONSENT_BANNER_SELECTOR);

    expect(banner.hidden).toBe(true);
  });

  // As `storedAnalyticsChoice` reads it: a value nobody chose is no answer.
  it('leaves it when the stored value is not an answer', () => {
    localStorage.setItem(ANALYTICS_CONSENT_KEY, 'yes');
    const banner = serverBanner();

    hideAnsweredBanner(ANALYTICS_CONSENT_KEY, CONSENT_BANNER_SELECTOR);

    expect(banner.hidden).toBe(false);
  });

  // Blocked storage reads as a refusal, so there is nothing to ask.
  it('hides it when the browser blocks storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    });
    const banner = serverBanner();

    hideAnsweredBanner(ANALYTICS_CONSENT_KEY, CONSENT_BANNER_SELECTOR);

    expect(banner.hidden).toBe(true);
  });

  it('does nothing on a page without the question', () => {
    localStorage.setItem(ANALYTICS_CONSENT_KEY, 'denied');

    expect(() => hideAnsweredBanner(ANALYTICS_CONSENT_KEY, CONSENT_BANNER_SELECTOR)).not.toThrow();
  });

  // The page gets the function as text: it must stand on its own there.
  it('works as the script the page is sent', () => {
    localStorage.setItem(ANALYTICS_CONSENT_KEY, 'denied');
    const banner = serverBanner();

    runScript();

    expect(banner.hidden).toBe(true);
  });

  it('as a script, leaves the question for a visitor who has not answered', () => {
    const banner = serverBanner();

    runScript();

    expect(banner.hidden).toBe(false);
  });
});

// @vitest-environment jsdom
import {
  ANALYTICS_CONSENT_KEY,
  chooseAnalytics,
  closeConsentSettings,
  consentSettingsOpen,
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

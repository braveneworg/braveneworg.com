/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { act, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { ANALYTICS_CONSENT_KEY, closeConsentSettings, openConsentSettings } from '@/lib/analytics-consent';
import { GOOGLE_TAG_BOOTSTRAP } from '@/lib/google-analytics';

import { GoogleAnalytics } from './google-analytics';

interface ScriptProps {
  id?: string;
  src?: string;
  nonce?: string;
  children?: string;
}

const scripts: ScriptProps[] = [];

vi.mock('next/script', () => ({
  default: (props: ScriptProps) => {
    scripts.push(props);
    return null;
  },
}));

const ID = 'G-AB12CD34EF';
const DISABLE_FLAG = `ga-disable-${ID}`;
const TAG_SRC = `https://www.googletagmanager.com/gtm.js?id=${ID}`;

const question = (): HTMLElement | null => screen.queryByRole('region', { name: 'Analytics cookies' });

/** The scripts on the page after the last render, by what they load. */
const loaded = (): (string | undefined)[] => scripts.map(({ src, children }) => src ?? children);

describe('GoogleAnalytics', () => {
  const reload = vi.fn();

  beforeEach(() => {
    scripts.length = 0;
    reload.mockClear();
    vi.spyOn(globalThis.location, 'reload').mockImplementation(reload);
    localStorage.clear();
    act(() => closeConsentSettings());
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(globalThis, 'gtag');
    Reflect.deleteProperty(globalThis, DISABLE_FLAG);
    document.cookie = '_ga=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/';
  });

  // The question is part of the page the server sends, so it is in the
  // first paint: arriving after hydration it was the last thing drawn, and
  // on a short page the largest.
  describe('on the server', () => {
    it('sends the question', () => {
      expect(renderToString(<GoogleAnalytics id={ID} />)).toContain('aria-label="Analytics cookies"');
    });

    it('sends nothing that loads from Google', () => {
      renderToString(<GoogleAnalytics id={ID} />);

      expect(loaded()).toEqual([]);
    });
  });

  describe('on a first visit', () => {
    it('asks, and loads nothing from Google until it has an answer', () => {
      render(<GoogleAnalytics id={ID} />);

      expect([question() !== null, loaded()]).toEqual([true, []]);
    });

    it('starts the tag, then loads it, once the visitor allows it', () => {
      render(<GoogleAnalytics id={ID} />);

      fireEvent.click(screen.getByRole('button', { name: 'Allow' }));

      expect(loaded()).toEqual([GOOGLE_TAG_BOOTSTRAP, TAG_SRC]);
    });

    it('gives both scripts the CSP nonce', () => {
      render(<GoogleAnalytics id={ID} nonce="abc123" />);

      fireEvent.click(screen.getByRole('button', { name: 'Allow' }));

      expect(scripts.map(({ nonce }) => nonce)).toEqual(['abc123', 'abc123']);
    });

    it('puts the question away and remembers a yes', () => {
      render(<GoogleAnalytics id={ID} />);

      fireEvent.click(screen.getByRole('button', { name: 'Allow' }));

      expect([question(), localStorage.getItem(ANALYTICS_CONSENT_KEY)]).toEqual([null, 'granted']);
    });

    it('loads nothing from Google after a no, and remembers it', () => {
      render(<GoogleAnalytics id={ID} />);

      fireEvent.click(screen.getByRole('button', { name: 'No thanks' }));

      expect([question(), loaded(), localStorage.getItem(ANALYTICS_CONSENT_KEY)]).toEqual([null, [], 'denied']);
    });
  });

  // The presses that are key events are listened for only where the tag is.
  describe('key events', () => {
    const gtag = vi.fn();

    /** The events sent to the tag, by name: the consent commands are not events. */
    const events = (): unknown[] =>
      gtag.mock.calls.filter(([command]) => command === 'event').map(([, name]) => name as unknown);

    const renderWithPhoneLink = (): void => {
      render(
        <>
          <GoogleAnalytics id={ID} />
          <a href="tel:+19195550100">Call</a>
        </>
      );
    };

    beforeEach(() => {
      gtag.mockClear();
      Reflect.set(globalThis, 'gtag', gtag);
    });

    it('are sent for a visitor who allowed analytics', () => {
      localStorage.setItem(ANALYTICS_CONSENT_KEY, 'granted');
      renderWithPhoneLink();

      fireEvent.click(screen.getByRole('link', { name: 'Call' }));

      expect(events()).toEqual(['phone_call_click']);
    });

    // `gtag` is left on the page here on purpose: it is the listener that must be missing.
    it('are not sent for a visitor who refused', () => {
      localStorage.setItem(ANALYTICS_CONSENT_KEY, 'denied');
      renderWithPhoneLink();

      fireEvent.click(screen.getByRole('link', { name: 'Call' }));

      expect(events()).toEqual([]);
    });

    it('are not sent before the visitor has answered', () => {
      renderWithPhoneLink();

      fireEvent.click(screen.getByRole('link', { name: 'Call' }));

      expect(events()).toEqual([]);
    });
  });

  describe('on a later visit', () => {
    it('loads the tag without asking a visitor who allowed it', () => {
      localStorage.setItem(ANALYTICS_CONSENT_KEY, 'granted');

      render(<GoogleAnalytics id={ID} />);

      expect([question(), loaded()]).toEqual([null, [GOOGLE_TAG_BOOTSTRAP, TAG_SRC]]);
    });

    it('neither asks nor loads anything for a visitor who refused', () => {
      localStorage.setItem(ANALYTICS_CONSENT_KEY, 'denied');

      render(<GoogleAnalytics id={ID} />);

      expect([question(), loaded()]).toEqual([null, []]);
    });
  });

  describe('when a visitor who allowed it changes the answer', () => {
    const gtag = vi.fn();

    beforeEach(() => {
      gtag.mockClear();
      localStorage.setItem(ANALYTICS_CONSENT_KEY, 'granted');
      Reflect.set(globalThis, 'gtag', gtag);
      document.cookie = '_ga=GA1.1.1.2; Path=/';
      render(<GoogleAnalytics id={ID} />);
      act(() => openConsentSettings());
      gtag.mockClear();
    });

    it('asks again when the settings are opened', () => {
      expect(question()).not.toBeNull();
    });

    it('keeps the tag running while the question is open', () => {
      expect(Reflect.get(globalThis, DISABLE_FLAG)).toBe(false);
    });

    // A script cannot be unloaded from a page that is already open, and the
    // tag holds events it has not sent yet: with a real tag, one recorded
    // before the no was sent seconds after it. Loading the page again is the
    // only way to be rid of the tag and whatever it had queued.
    it('loads the page again on a no, so the tag is gone from it', () => {
      fireEvent.click(screen.getByRole('button', { name: 'No thanks' }));

      expect(reload).toHaveBeenCalledTimes(1);
    });

    // Until the page is gone the tag is told to stop three ways: Google's off
    // switch, its consent command, and the removal of the cookies it set.
    it('switches Google Analytics off on a no', () => {
      fireEvent.click(screen.getByRole('button', { name: 'No thanks' }));

      expect(Reflect.get(globalThis, DISABLE_FLAG)).toBe(true);
    });

    it('tells the tag analytics storage is denied', () => {
      fireEvent.click(screen.getByRole('button', { name: 'No thanks' }));

      expect(gtag).toHaveBeenCalledWith('consent', 'update', { analytics_storage: 'denied' });
    });

    it('removes the cookies the tag set', () => {
      fireEvent.click(screen.getByRole('button', { name: 'No thanks' }));

      expect(document.cookie).not.toContain('_ga');
    });

    it('switches it back on when the visitor allows it again', () => {
      fireEvent.click(screen.getByRole('button', { name: 'No thanks' }));
      act(() => openConsentSettings());
      gtag.mockClear();

      fireEvent.click(screen.getByRole('button', { name: 'Allow' }));

      expect([Reflect.get(globalThis, DISABLE_FLAG), gtag.mock.calls]).toEqual([
        false,
        [['consent', 'update', { analytics_storage: 'granted' }]],
      ]);
    });

    it('leaves the answer alone when the question is dismissed', () => {
      fireEvent.keyDown(screen.getByRole('region', { name: 'Analytics cookies' }), { key: 'Escape' });

      expect([question(), localStorage.getItem(ANALYTICS_CONSENT_KEY), Reflect.get(globalThis, DISABLE_FLAG)]).toEqual([
        null,
        'granted',
        false,
      ]);
    });
  });

  // A visitor who refused has no tag on the page: there is nothing to tell and nothing to be rid of.
  it('does not fail when a refusal finds no tag on the page', () => {
    localStorage.setItem(ANALYTICS_CONSENT_KEY, 'denied');

    expect(() => render(<GoogleAnalytics id={ID} />)).not.toThrow();
  });

  it('does not load the page again for a first no, or for a visitor who refused earlier', () => {
    render(<GoogleAnalytics id={ID} />);
    fireEvent.click(screen.getByRole('button', { name: 'No thanks' }));
    render(<GoogleAnalytics id={ID} />);

    expect(reload).not.toHaveBeenCalled();
  });
});

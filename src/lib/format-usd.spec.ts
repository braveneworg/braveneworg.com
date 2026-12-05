/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { formatUsd, formatUsdExact } from './format-usd';

describe('formatUsd', () => {
  it('writes a whole-dollar price without cents, as the site does', () => {
    expect(formatUsd(250)).toBe('$250');
  });

  it('keeps cents when there are any', () => {
    expect(formatUsd(149.5)).toBe('$149.50');
  });

  it('groups thousands', () => {
    expect(formatUsd(4500)).toBe('$4,500');
  });
});

// Building a formatter is slow: the browser loads its locale data for it. The audit page's script holds this
// module and is prefetched from the header's button on every page, so two built as the module loaded took 77 ms
// of every page's load at a phone's speed, for prices that page never wrote.
describe('the formatters behind both', () => {
  const NativeNumberFormat = Intl.NumberFormat;
  let built = 0;

  // The real formatter, counted: a spy on a constructor does not hand back what `new` made.
  class CountedNumberFormat extends NativeNumberFormat {
    constructor(locales?: string, options?: Intl.NumberFormatOptions) {
      super(locales, options);
      built += 1;
    }
  }

  const setNumberFormat = (
    value: new (locales?: string, options?: Intl.NumberFormatOptions) => Intl.NumberFormat
  ): void => {
    Object.defineProperty(Intl, 'NumberFormat', { value, configurable: true, writable: true });
  };

  interface FormatUsdModule {
    formatUsd: typeof formatUsd;
    formatUsdExact: typeof formatUsdExact;
  }

  /** The module, loaded anew with every formatter it builds counted. */
  const load = async (): Promise<FormatUsdModule> => {
    vi.resetModules();
    built = 0;
    setNumberFormat(CountedNumberFormat);

    return import('./format-usd');
  };

  afterEach(() => setNumberFormat(NativeNumberFormat));

  it('are not built as the module loads', async () => {
    await load();

    expect(built).toBe(0);
  });

  it('are built once each, however many prices are written', async () => {
    const fresh = await load();

    fresh.formatUsd(250);
    fresh.formatUsd(4500);
    fresh.formatUsd(149.5);
    fresh.formatUsdExact(1200);

    expect(built).toBe(2);
  });
});

describe('formatUsdExact', () => {
  // A column of costs reads as a column only when every one shows its cents.
  it('always writes the cents, as an invoice does', () => {
    expect([formatUsdExact(1200), formatUsdExact(375.5), formatUsdExact(0)]).toEqual(['$1,200.00', '$375.50', '$0.00']);
  });
});

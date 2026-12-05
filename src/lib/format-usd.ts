/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * A US dollar formatter, built when a price is first written and kept.
 *
 * Building one is slow: the browser loads its locale data for it. The audit
 * page's script holds this module, and every page prefetches that script
 * from the header's button, so two formatters built as the module loaded
 * cost every page 77 ms at a phone's speed for prices it never wrote.
 */
const dollars = (options: Intl.NumberFormatOptions): (() => Intl.NumberFormat) => {
  let formatter: Intl.NumberFormat | undefined;

  return () => {
    formatter ??= new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', ...options });

    return formatter;
  };
};

const whole = dollars({ maximumFractionDigits: 0 });
const withCents = dollars({ minimumFractionDigits: 2 });

/** `250` → `"$250"`, `149.5` → `"$149.50"`: the way the site's own copy writes prices. */
export const formatUsd = (amount: number): string => (Number.isInteger(amount) ? whole() : withCents()).format(amount);

/** `1200` → `"$1,200.00"`: the way an invoice writes an amount, so a column of costs lines up. */
export const formatUsdExact = (amount: number): string => withCents().format(amount);

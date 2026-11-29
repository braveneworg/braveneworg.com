/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

const whole = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const withCents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });

/** `250` → `"$250"`, `149.5` → `"$149.50"`: the way the site's own copy writes prices. */
export const formatUsd = (amount: number): string => (Number.isInteger(amount) ? whole : withCents).format(amount);

/** `1200` → `"$1,200.00"`: the way an invoice writes an amount, so a column of costs lines up. */
export const formatUsdExact = (amount: number): string => withCents.format(amount);

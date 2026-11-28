/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// A dollar sign, digits with their commas, and cents if any. A comma or a full
// stop that only ends the amount ("$4,500, then", "is $250.") is matched too
// and changes nothing: `Number('250.')` is 250.
const AMOUNT = /\$\d[\d,]*\.?\d*/g;
const NOT_NUMERIC = /[$,]/g;

/**
 * The lowest dollar amount a displayed price names: `'from $4,500'` → `4500`,
 * `'$149/mo (Essential) · $299/mo (Plus)'` → `149`. `null` when it names
 * none. Search engines are told this number, so it can never disagree with
 * the price a visitor reads.
 */
export const lowestUsd = (price: string): number | null => {
  const amounts = [...price.matchAll(AMOUNT)].map(([amount]) => Number(amount.replaceAll(NOT_NUMERIC, '')));

  return amounts.length > 0 ? Math.min(...amounts) : null;
};

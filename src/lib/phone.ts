/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

const NON_DIGITS = /\D/g;
const US_NATIONAL_LENGTH = 10;
const US_WITH_COUNTRY_CODE = /^1\d{10}$/;

/** `"(919) 555-0100"` → `"tel:+19195550100"`. */
export const toTelHref = (phone: string): string => {
  const digits = phone.replace(NON_DIGITS, '');

  if (digits.length === US_NATIONAL_LENGTH) {
    return `tel:+1${digits}`;
  }

  return US_WITH_COUNTRY_CODE.test(digits) ? `tel:+${digits}` : `tel:${digits}`;
};

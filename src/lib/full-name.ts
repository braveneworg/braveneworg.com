/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

interface Names {
  firstName?: string | null;
  lastName?: string | null;
}

/** A person's first and last name as one: "Pat Owner". Whichever there is when one is missing. */
export const fullName = ({ firstName, lastName }: Names): string => [firstName, lastName].filter(Boolean).join(' ');

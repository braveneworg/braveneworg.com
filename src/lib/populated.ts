/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * The documents of a relationship field that the read populated. Payload
 * returns a bare id for anything past the requested depth, or anything the
 * reader may not see (a draft, for a visitor); those are dropped.
 */
export const populated = <TDoc extends object>(values: (string | TDoc)[] | null | undefined): TDoc[] =>
  (values ?? []).filter((value): value is TDoc => typeof value === 'object');

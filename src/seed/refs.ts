/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** Slug → id of a document the seed has already written. */
export type SeedIds = ReadonlyMap<string, string>;

/** The ids for `slugs`, in order. Throws when the seed did not write one. */
export const idsFor = (ids: SeedIds, collection: string, slugs: readonly string[]): string[] =>
  slugs.map((slug) => {
    const id = ids.get(slug);

    if (id === undefined) {
      throw new Error(`Seed has no ${collection} doc "${slug}"`);
    }

    return id;
  });

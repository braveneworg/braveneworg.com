/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { RequiredDataFromCollectionSlug } from 'payload';

export type CategorySeed = RequiredDataFromCollectionSlug<'categories'>;

// One category for the owner-facing articles the business plan calls for.
// A single post under a single category reads as a label, not a taxonomy.
export const categorySeeds: CategorySeed[] = [{ title: 'For owners', slug: 'for-owners' }];

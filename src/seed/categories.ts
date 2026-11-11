import type { RequiredDataFromCollectionSlug } from 'payload';

export type CategorySeed = RequiredDataFromCollectionSlug<'categories'>;

// One category for the owner-facing articles the business plan calls for.
// A single post under a single category reads as a label, not a taxonomy.
export const categorySeeds: CategorySeed[] = [{ title: 'For owners', slug: 'for-owners' }];

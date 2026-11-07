import type { RequiredDataFromCollectionSlug } from 'payload';

import { idsFor, type SeedIds } from './refs';

export type TownSeed = RequiredDataFromCollectionSlug<'towns'>;

const NCPS = 'north-carolina-pro-services';

// The six towns in the business plan, in its order. NCPS works in every one
// except Wake Forest, so those five pages carry it as local proof.
const TOWNS: { name: string; slug: string; ncps: boolean }[] = [
  { name: 'Wake Forest', slug: 'wake-forest', ncps: false },
  { name: 'Raleigh', slug: 'raleigh', ncps: true },
  { name: 'Durham', slug: 'durham', ncps: true },
  { name: 'Cary', slug: 'cary', ncps: true },
  { name: 'Apex', slug: 'apex', ncps: true },
  { name: 'Chapel Hill', slug: 'chapel-hill', ncps: true },
];

export const buildTowns = ({ caseStudies }: { caseStudies: SeedIds }): TownSeed[] =>
  TOWNS.map(({ name, slug, ncps }) => ({
    name,
    slug,
    headline: `Websites that bring ${name} service businesses more calls.`,
    intro: 'Fast, mobile-first, accessible, and built by a senior engineer in Wake Forest.',
    caseStudies: ncps ? idsFor(caseStudies, 'case-studies', [NCPS]) : [],
    _status: 'published',
  }));

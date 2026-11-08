import type { RequiredDataFromCollectionSlug } from 'payload';

import { idsFor, type SeedIds } from './refs';

export type CaseStudySeed = RequiredDataFromCollectionSlug<'case-studies'>;

const NCPS_SCREENSHOT = 'ncpsweb-phone-1.webp';

// From the business plan's "Case studies" section. Nothing here is invented:
// the before/after numbers and the owner quote do not exist yet. The hero
// image is the phone screenshot of ncpsweb.com the owner uploaded.
export const buildCaseStudies = ({ media }: { media: SeedIds }): CaseStudySeed[] => [
  {
    title: 'North Carolina Pro Services',
    slug: 'north-carolina-pro-services',
    client: 'North Carolina Pro Services',
    website: 'https://ncpsweb.com',
    summary:
      'A Triangle home renovation company serving Raleigh, Durham, Chapel Hill, Cary and Apex. Quote and call buttons above the fold, seven services, a four-step process and three featured projects.',
    needs: 'Leads for remodeling jobs, and trust for high-ticket work.',
    built: [
      { item: 'Quote and call CTAs above the fold' },
      { item: 'Seven services' },
      { item: 'A four-step process' },
      { item: 'Three featured projects' },
      { item: 'Hours and service area in the footer' },
    ],
    // TODO: metrics and testimonial pending from client
    metrics: [],
    testimonials: [],
    heroImage: idsFor(media, 'media', [NCPS_SCREENSHOT])[0],
    _status: 'published',
  },
];

import type { RequiredDataFromCollectionSlug } from 'payload';

export type CaseStudySeed = RequiredDataFromCollectionSlug<'case-studies'>;

// From the business plan's "Case studies" section. Nothing here is invented:
// the before/after numbers and the owner quote do not exist yet.
export const caseStudySeeds: CaseStudySeed[] = [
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
    _status: 'published',
  },
];

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { PLAN_PRICES, resolvePriceTokens } from '@/lib/price-tokens';
import type { CaseStudy, Service, Testimonial, Town } from '@/payload-types';
import { buildCaseStudies } from '@/seed/case-studies';
import { mediaSeeds } from '@/seed/media';
import { serviceSeeds } from '@/seed/services';
import { buildTowns } from '@/seed/towns';

// Populated documents for the block examples. Everything comes from the seed,
// so the styleguide shows the real business-plan copy, except the testimonial,
// which is plainly marked as a sample: no client has supplied one yet.
const STAMP = { createdAt: '2026-11-05T00:00:00.000Z', updatedAt: '2026-11-05T00:00:00.000Z' };

// The seed names each price by its token; the examples show the plan's prices.
export const exampleServices: Service[] = resolvePriceTokens(serviceSeeds, PLAN_PRICES).map((seed) => ({
  ...seed,
  ...STAMP,
  id: `example-${seed.slug}`,
}));

// Media stays an id, as a depth-0 read leaves it: the examples draw no images.
const exampleMedia = new Map(mediaSeeds.map(({ filename }) => [filename, `example-${filename}`]));

export const exampleCaseStudies: CaseStudy[] = buildCaseStudies({ media: exampleMedia }).map((seed) => ({
  ...seed,
  ...STAMP,
  id: `example-${seed.slug}`,
}));

export const exampleTowns: Town[] = buildTowns({
  caseStudies: new Map(exampleCaseStudies.map(({ slug, id }) => [slug, id])),
  media: exampleMedia,
}).map((seed) => ({ ...seed, ...STAMP, id: `example-${seed.slug}` }));

export const exampleTestimonial: Testimonial = {
  ...STAMP,
  id: 'example-testimonial',
  quote: 'Sample quote. Real testimonials come from clients and are added in the admin.',
  author: 'Sample client',
  business: 'Sample business',
};

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { TestimonialsBlock } from '@/payload-types';

import { exampleTestimonial } from './example-docs';

// Shared by the styleguide and the spec.
export const testimonialsExample: TestimonialsBlock = {
  blockType: 'testimonials',
  heading: 'Reviews',
  testimonials: [exampleTestimonial],
};

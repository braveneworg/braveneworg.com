import type { TestimonialsBlock } from '@/payload-types';

import { exampleTestimonial } from './example-docs';

// Shared by the styleguide and the spec.
export const testimonialsExample: TestimonialsBlock = {
  blockType: 'testimonials',
  heading: 'Reviews',
  testimonials: [exampleTestimonial],
};

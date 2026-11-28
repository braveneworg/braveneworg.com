/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { HeroBlock } from '@/payload-types';
import { MAPS_URL } from '@/seed/site-settings';

import { exampleCaseStudies } from './example-docs';

// Shared by the styleguide and the spec: the home hero of the design.
export const heroExample: HeroBlock = {
  blockType: 'hero',
  location: { label: 'Wake Forest, NC', href: MAPS_URL },
  eyebrow: 'Serving the Triangle, surrounding communities, and beyond',
  heading: 'Websites that bring Triangle service businesses more calls.',
  subheading: 'Fast, mobile-first, accessible, and built by a senior engineer in Wake Forest.',
  primaryCta: { label: 'Request a website audit', href: '/audit' },
  secondaryCta: { label: 'See our work', href: '/work' },
  imagePlaceholder: 'Phone screenshot: client site, above the fold',
  imageWebsite: 'https://ncpsweb.com',
  imageCaseStudy: exampleCaseStudies[0],
};

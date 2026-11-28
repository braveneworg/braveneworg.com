/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { CaseStudyTeaserBlock } from '@/payload-types';

import { exampleCaseStudies } from './example-docs';

// Shared by the styleguide and the spec. The heading is the card's eyebrow.
export const caseStudyTeaserExample: CaseStudyTeaserBlock = {
  blockType: 'caseStudyTeaser',
  heading: 'Case study · Home services',
  icon: 'home',
  caseStudy: exampleCaseStudies[0],
};

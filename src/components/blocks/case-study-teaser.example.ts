import type { CaseStudyTeaserBlock } from '@/payload-types';

import { exampleCaseStudies } from './example-docs';

// Shared by the styleguide and the spec. The heading is the card's eyebrow.
export const caseStudyTeaserExample: CaseStudyTeaserBlock = {
  blockType: 'caseStudyTeaser',
  heading: 'Case study · Home services',
  icon: 'home',
  caseStudy: exampleCaseStudies[0],
};

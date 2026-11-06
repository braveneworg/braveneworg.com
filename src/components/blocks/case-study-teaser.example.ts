import type { CaseStudyTeaserBlock } from '@/payload-types';

import { exampleCaseStudies } from './example-docs';

// Shared by the styleguide and the spec.
export const caseStudyTeaserExample: CaseStudyTeaserBlock = {
  blockType: 'caseStudyTeaser',
  heading: 'Work',
  caseStudy: exampleCaseStudies[0],
};

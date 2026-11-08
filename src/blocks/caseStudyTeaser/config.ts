import type { Block } from 'payload';

import { iconField } from '@/lib/fields/icon';

export const CaseStudyTeaser: Block = {
  slug: 'caseStudyTeaser',
  interfaceName: 'CaseStudyTeaserBlock',
  fields: [
    { name: 'heading', type: 'text', required: true },
    iconField({ description: 'Drawn before the heading.' }),
    { name: 'caseStudy', type: 'relationship', relationTo: 'case-studies', required: true },
  ],
};

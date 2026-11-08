import type { Block } from 'payload';

export const CaseStudyTeaser: Block = {
  slug: 'caseStudyTeaser',
  interfaceName: 'CaseStudyTeaserBlock',
  fields: [
    { name: 'heading', type: 'text', required: true },
    { name: 'caseStudy', type: 'relationship', relationTo: 'case-studies', required: true },
  ],
};

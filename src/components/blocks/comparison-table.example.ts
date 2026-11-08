import type { ComparisonTableBlock } from '@/payload-types';

import { exampleServices } from './example-docs';

// Shared by the styleguide and the spec.
export const comparisonTableExample: ComparisonTableBlock = {
  blockType: 'comparisonTable',
  heading: 'Packages at a glance',
  columns: ['Package', 'Price', 'Timeline'],
  rows: exampleServices.map(({ title, price, timeline }) => ({ label: title, values: [price, timeline] })),
};

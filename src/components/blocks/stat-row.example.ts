import type { StatRowBlock } from '@/payload-types';

// Shared by the styleguide and the spec: the four outcomes of the design.
export const statRowExample: StatRowBlock = {
  blockType: 'statRow',
  stats: [
    { value: '< 2s', label: 'to load on a phone' },
    { value: 'AA', label: 'WCAG 2.2 accessible, every page' },
    { value: '24/7', label: 'monitored, backed up, patched' },
    { value: 'Local', label: 'found in Google Maps' },
  ],
};

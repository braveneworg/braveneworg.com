import type { StatRowBlock } from '@/payload-types';

// Shared by the styleguide and the spec.
export const statRowExample: StatRowBlock = {
  blockType: 'statRow',
  stats: [
    { value: 'Under 2 seconds', label: 'to load on a phone' },
    { value: 'Accessible', label: 'works for customers with disabilities' },
    { value: 'Secure', label: "won't get hacked or go down" },
    { value: 'Local', label: 'shows up in local Google results' },
  ],
};

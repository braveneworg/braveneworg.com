import type { PackagesGridBlock } from '@/payload-types';

import { exampleServices } from './example-docs';

// Shared by the styleguide and the spec.
export const packagesGridExample: PackagesGridBlock = {
  blockType: 'packagesGrid',
  heading: 'Packages',
  services: exampleServices.filter(({ featured }) => featured),
  cta: { label: 'See every package', href: '/services' },
};

import type { PackagesGridBlock } from '@/payload-types';

import { exampleServices } from './example-docs';

// Shared by the styleguide and the spec: the packages section of the design.
export const packagesGridExample: PackagesGridBlock = {
  blockType: 'packagesGrid',
  heading: 'Fixed prices. No surprises.',
  intro: 'Pick the package that fits where your business is today.',
  services: exampleServices.filter(({ featured }) => featured),
  note: 'Every site can stay on a Care Plan: hosting, backups, monitoring and monthly changes from $149/mo.',
  noteIcon: 'wrench',
  cta: { label: 'See every package', href: '/services' },
};

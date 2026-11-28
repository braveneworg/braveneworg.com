/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { PackagesGridBlock } from '@/payload-types';

import { exampleServices } from './example-docs';

// Shared by the styleguide and the spec: the packages section of the design, under the owner's heading.
export const packagesGridExample: PackagesGridBlock = {
  blockType: 'packagesGrid',
  heading: 'Flexible prices. No surprises. Financing available.',
  intro: 'Pick the package that fits where your business is today.',
  services: exampleServices.filter(({ featured }) => featured),
  note: 'Every site can stay on a Care Plan: hosting, backups, monitoring and monthly changes from $149/mo.',
  noteIcon: 'wrench',
  cta: { label: 'See every package', href: '/services' },
};

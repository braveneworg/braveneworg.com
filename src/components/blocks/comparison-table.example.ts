/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ComparisonTableBlock } from '@/payload-types';

import { exampleServices } from './example-docs';

// Shared by the styleguide and the spec.
export const comparisonTableExample: ComparisonTableBlock = {
  blockType: 'comparisonTable',
  heading: 'Packages at a glance',
  columns: ['Package', 'Price', 'Timeline'],
  rows: exampleServices.map(({ title, price, timeline }) => ({ label: title, values: [price, timeline] })),
};

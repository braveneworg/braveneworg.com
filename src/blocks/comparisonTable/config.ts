/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Block } from 'payload';

export const ComparisonTable: Block = {
  slug: 'comparisonTable',
  interfaceName: 'ComparisonTableBlock',
  fields: [
    { name: 'heading', type: 'text', required: true },
    {
      name: 'columns',
      type: 'text',
      hasMany: true,
      required: true,
      admin: { description: 'Column headings, left to right. The first one heads the row labels.' },
    },
    {
      name: 'rows',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        { name: 'label', type: 'text', required: true },
        {
          name: 'values',
          type: 'text',
          hasMany: true,
          required: true,
          admin: { description: 'One value per column after the first, in the same order.' },
        },
      ],
    },
  ],
};

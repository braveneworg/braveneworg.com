/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Block } from 'payload';

import { iconField } from '@/lib/fields/icon';
import { linkField } from '@/lib/fields/link';

export const PackagesGrid: Block = {
  slug: 'packagesGrid',
  interfaceName: 'PackagesGridBlock',
  fields: [
    { name: 'heading', type: 'text', required: true },
    { name: 'intro', type: 'textarea' },
    { name: 'services', type: 'relationship', relationTo: 'services', hasMany: true, required: true },
    {
      name: 'note',
      type: 'textarea',
      admin: { description: 'One line under the packages, e.g. what the Care Plan adds.' },
    },
    iconField({ name: 'noteIcon', description: 'Drawn before the note.' }),
    linkField({ name: 'cta', required: false }),
  ],
};

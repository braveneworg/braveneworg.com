/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Block } from 'payload';

export const TownsServed: Block = {
  slug: 'townsServed',
  interfaceName: 'TownsServedBlock',
  fields: [
    { name: 'heading', type: 'text', required: true },
    { name: 'intro', type: 'textarea' },
    { name: 'towns', type: 'relationship', relationTo: 'towns', hasMany: true, required: true },
  ],
};

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Block } from 'payload';

import { iconField } from '@/lib/fields/icon';
import { linkField } from '@/lib/fields/link';

export const CtaBanner: Block = {
  slug: 'ctaBanner',
  interfaceName: 'CtaBannerBlock',
  fields: [
    { name: 'heading', type: 'text', required: true },
    { name: 'body', type: 'textarea' },
    iconField({ description: 'Drawn beside the heading.' }),
    linkField({ name: 'cta' }),
  ],
};

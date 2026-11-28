/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { TownsServedBlock } from '@/payload-types';

import { exampleTowns } from './example-docs';

// Shared by the styleguide and the spec.
export const townsServedExample: TownsServedBlock = {
  blockType: 'townsServed',
  heading: 'Towns we serve',
  towns: exampleTowns,
};

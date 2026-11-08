import type { TownsServedBlock } from '@/payload-types';

import { exampleTowns } from './example-docs';

// Shared by the styleguide and the spec.
export const townsServedExample: TownsServedBlock = {
  blockType: 'townsServed',
  heading: 'Towns we serve',
  towns: exampleTowns,
};

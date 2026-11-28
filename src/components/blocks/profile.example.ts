/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ProfileBlock } from '@/payload-types';
import { paragraphs } from '@/seed/lexical';

// Shared by the styleguide and the spec: the About page's bio, with the slot
// held until the owner uploads the headshot.
export const profileExample: ProfileBlock = {
  blockType: 'profile',
  imagePlaceholder: 'Headshot',
  content: paragraphs(
    '10+ years building for Cisco, Centene and NCR.',
    "What that means for a local business: your site loads in under two seconds on a phone, works for customers with disabilities, won't get hacked or go down, and shows up in local Google results."
  ),
};

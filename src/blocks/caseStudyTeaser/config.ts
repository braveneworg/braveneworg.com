/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Block } from 'payload';

import { iconField } from '@/lib/fields/icon';

export const CaseStudyTeaser: Block = {
  slug: 'caseStudyTeaser',
  interfaceName: 'CaseStudyTeaserBlock',
  fields: [
    { name: 'heading', type: 'text', required: true },
    iconField({ description: 'Drawn before the heading.' }),
    { name: 'caseStudy', type: 'relationship', relationTo: 'case-studies', required: true },
  ],
};

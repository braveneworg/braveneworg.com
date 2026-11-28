/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Block } from 'payload';

import { CaseStudyTeaser } from './caseStudyTeaser/config';
import { ComparisonTable } from './comparisonTable/config';
import { CtaBanner } from './ctaBanner/config';
import { Faq } from './faq/config';
import { Hero } from './hero/config';
import { PackagesGrid } from './packagesGrid/config';
import { ProcessSteps } from './processSteps/config';
import { Profile } from './profile/config';
import { QuoteBand } from './quoteBand/config';
import { RichText } from './richText/config';
import { StatRow } from './statRow/config';
import { TestimonialsBlock } from './testimonials/config';
import { TownsServed } from './townsServed/config';

/** Every block an editor can add to a page layout, in admin menu order. */
export const layoutBlocks: Block[] = [
  Hero,
  PackagesGrid,
  QuoteBand,
  CaseStudyTeaser,
  TestimonialsBlock,
  TownsServed,
  ProcessSteps,
  Faq,
  CtaBanner,
  RichText,
  Profile,
  ComparisonTable,
  StatRow,
];

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Fragment, type ReactNode } from 'react';

import type { Page } from '@/payload-types';

import { CaseStudyTeaser } from './case-study-teaser';
import { ComparisonTable } from './comparison-table';
import { CtaBanner } from './cta-banner';
import { Faq } from './faq';
import { Hero } from './hero';
import { PackagesGrid } from './packages-grid';
import { ProcessSteps } from './process-steps';
import { Profile } from './profile';
import { RichTextContent } from './rich-text';
import { SiteQuoteBand } from './site-quote-band';
import { StatRow } from './stat-row';
import { Testimonials } from './testimonials';
import { TownsServed } from './towns-served';

type LayoutBlock = Page['layout'][number];

/** Where a block stands in the layout: what the page is and which blocks sit either side of it. */
interface Placement {
  /** The home page: its hero takes the wide landing spotlight. */
  landing: boolean;
  previous?: LayoutBlock;
  next?: LayoutBlock;
}

/** Blocks that show other documents: services, case studies, towns, quotes, and Site settings in the quote band. */
const renderEmbeddingBlock = (block: LayoutBlock, placement: Placement): ReactNode => {
  switch (block.blockType) {
    case 'hero':
      // A profile straight after the hero lifts its photo over the band's edge.
      return <Hero {...block} landing={placement.landing} overlapped={placement.next?.blockType === 'profile'} />;
    case 'packagesGrid':
      return <PackagesGrid {...block} />;
    case 'quoteBand':
      return <SiteQuoteBand {...block} />;
    case 'caseStudyTeaser':
      return <CaseStudyTeaser {...block} />;
    case 'testimonials':
      return <Testimonials {...block} />;
    case 'townsServed':
      return <TownsServed {...block} />;
    default:
      return renderContentBlock(block, placement);
  }
};

/** Blocks whose content is all in the block itself. */
const renderContentBlock = (block: LayoutBlock, { previous }: Placement): ReactNode => {
  switch (block.blockType) {
    case 'processSteps':
      return <ProcessSteps {...block} />;
    case 'faq':
      return <Faq {...block} />;
    case 'ctaBanner':
      return <CtaBanner {...block} />;
    case 'richText':
      return <RichTextContent {...block} />;
    case 'profile':
      return <Profile {...block} lifted={previous?.blockType === 'hero'} />;
    case 'comparisonTable':
      return <ComparisonTable {...block} />;
    case 'statRow':
      return <StatRow {...block} />;
  }
};

interface RenderBlocksProps {
  blocks: Page['layout'];
  /** The home page: its hero takes the wide landing spotlight. */
  landing?: boolean;
}

/** A page layout from the CMS, one component per block, in order. */
export const RenderBlocks = ({ blocks, landing = false }: RenderBlocksProps) =>
  blocks.map((block, index) => (
    <Fragment key={block.id ?? block.blockType}>
      {renderEmbeddingBlock(block, { landing, previous: blocks[index - 1], next: blocks[index + 1] })}
    </Fragment>
  ));

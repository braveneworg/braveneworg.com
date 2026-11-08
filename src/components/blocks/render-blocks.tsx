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
import { StatRow } from './stat-row';
import { Testimonials } from './testimonials';
import { TownsServed } from './towns-served';

type LayoutBlock = Page['layout'][number];

/** Blocks that show other documents: services, case studies, towns, quotes. */
const renderEmbeddingBlock = (block: LayoutBlock, landing: boolean): ReactNode => {
  switch (block.blockType) {
    case 'hero':
      return <Hero {...block} landing={landing} />;
    case 'packagesGrid':
      return <PackagesGrid {...block} />;
    case 'caseStudyTeaser':
      return <CaseStudyTeaser {...block} />;
    case 'testimonials':
      return <Testimonials {...block} />;
    case 'townsServed':
      return <TownsServed {...block} />;
    default:
      return renderContentBlock(block);
  }
};

/** Blocks whose content is all in the block itself. */
const renderContentBlock = (block: LayoutBlock): ReactNode => {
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
      return <Profile {...block} />;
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
  blocks.map((block) => <Fragment key={block.id ?? block.blockType}>{renderEmbeddingBlock(block, landing)}</Fragment>);

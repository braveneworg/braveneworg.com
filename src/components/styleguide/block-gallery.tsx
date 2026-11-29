/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ReactNode } from 'react';

import { CaseStudyTeaser } from '@/components/blocks/case-study-teaser';
import { caseStudyTeaserExample } from '@/components/blocks/case-study-teaser.example';
import { ComparisonTable } from '@/components/blocks/comparison-table';
import { comparisonTableExample } from '@/components/blocks/comparison-table.example';
import { CtaBanner } from '@/components/blocks/cta-banner';
import { ctaBannerExample } from '@/components/blocks/cta-banner.example';
import { Faq } from '@/components/blocks/faq';
import { faqExample } from '@/components/blocks/faq.example';
import { Hero } from '@/components/blocks/hero';
import { heroExample } from '@/components/blocks/hero.example';
import { PackagesGrid } from '@/components/blocks/packages-grid';
import { packagesGridExample } from '@/components/blocks/packages-grid.example';
import { ProcessSteps } from '@/components/blocks/process-steps';
import { processStepsExample } from '@/components/blocks/process-steps.example';
import { Profile } from '@/components/blocks/profile';
import { profileExample } from '@/components/blocks/profile.example';
import { QuoteBand } from '@/components/blocks/quote-band';
import { quoteBandContact, quoteBandExample } from '@/components/blocks/quote-band.example';
import { RichTextContent } from '@/components/blocks/rich-text';
import { richTextExample } from '@/components/blocks/rich-text.example';
import { StatRow } from '@/components/blocks/stat-row';
import { statRowExample } from '@/components/blocks/stat-row.example';
import { Testimonials } from '@/components/blocks/testimonials';
import { testimonialsExample } from '@/components/blocks/testimonials.example';
import { TownsServed } from '@/components/blocks/towns-served';
import { townsServedExample } from '@/components/blocks/towns-served.example';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';

// Every block in `src/blocks`, in the admin's order, with its shared example.
const BLOCKS: { slug: string; preview: ReactNode }[] = [
  { slug: 'hero', preview: <Hero {...heroExample} /> },
  { slug: 'packagesGrid', preview: <PackagesGrid {...packagesGridExample} /> },
  { slug: 'quoteBand', preview: <QuoteBand {...quoteBandExample} {...quoteBandContact} /> },
  { slug: 'caseStudyTeaser', preview: <CaseStudyTeaser {...caseStudyTeaserExample} /> },
  { slug: 'testimonials', preview: <Testimonials {...testimonialsExample} /> },
  { slug: 'townsServed', preview: <TownsServed {...townsServedExample} /> },
  { slug: 'processSteps', preview: <ProcessSteps {...processStepsExample} /> },
  { slug: 'faq', preview: <Faq {...faqExample} /> },
  { slug: 'ctaBanner', preview: <CtaBanner {...ctaBannerExample} /> },
  { slug: 'richText', preview: <RichTextContent {...richTextExample} /> },
  { slug: 'profile', preview: <Profile {...profileExample} /> },
  { slug: 'comparisonTable', preview: <ComparisonTable {...comparisonTableExample} /> },
  { slug: 'statRow', preview: <StatRow {...statRowExample} /> },
];

export const BlockGallery = () => (
  <div className="flex flex-col gap-12">
    {BLOCKS.map(({ slug, preview }) => (
      <div key={slug} className="flex flex-col gap-3">
        <Container>
          <Heading level={3} size="sm" className="text-muted font-mono">
            {slug}
          </Heading>
        </Container>
        <div className="border-line border-y">{preview}</div>
      </div>
    ))}
  </div>
);

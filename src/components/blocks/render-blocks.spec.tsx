/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import type { Page } from '@/payload-types';

import { caseStudyTeaserExample } from './case-study-teaser.example';
import { comparisonTableExample } from './comparison-table.example';
import { ctaBannerExample } from './cta-banner.example';
import { faqExample } from './faq.example';
import { heroExample } from './hero.example';
import { packagesGridExample } from './packages-grid.example';
import { processStepsExample } from './process-steps.example';
import { profileExample } from './profile.example';
import { quoteBandExample } from './quote-band.example';
import { RenderBlocks } from './render-blocks';
import { richTextExample } from './rich-text.example';
import { statRowExample } from './stat-row.example';
import { testimonialsExample } from './testimonials.example';
import { townsServedExample } from './towns-served.example';

// The quote band reads Site settings before it draws, which a browser-side render cannot wait for: the stand-in
// draws the same band with fixed details. `site-quote-band.spec.tsx` holds the read.
vi.mock('./site-quote-band', async () => {
  const { QuoteBand } = await import('./quote-band');

  return {
    SiteQuoteBand: (block: Parameters<typeof QuoteBand>[0]) => (
      <QuoteBand {...block} phone="(919) 555-0100" email="web@example.com" />
    ),
  };
});

const withId = <TBlock extends object>(block: TBlock, id: string): TBlock & { id: string } => ({ ...block, id });

const LAYOUT: Page['layout'] = [
  withId(heroExample, 'b1'),
  withId(packagesGridExample, 'b2'),
  withId(caseStudyTeaserExample, 'b3'),
  withId(testimonialsExample, 'b4'),
  withId(townsServedExample, 'b5'),
  withId(processStepsExample, 'b6'),
  withId(faqExample, 'b7'),
  withId(ctaBannerExample, 'b8'),
  withId(richTextExample, 'b9'),
  withId(comparisonTableExample, 'b10'),
  withId(statRowExample, 'b11'),
  withId(profileExample, 'b12'),
  withId(quoteBandExample, 'b13'),
];

describe('RenderBlocks', () => {
  it('renders every block type, in layout order', () => {
    render(<RenderBlocks blocks={LAYOUT} />);

    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'Flexible prices. No surprises. Financing available.',
      'Case study · Home services',
      'Reviews',
      'Towns we serve',
      'How it works',
      'Questions',
      'Send us your website.',
    ]);
  });

  it('renders the quote band, which has no heading of its own', () => {
    render(<RenderBlocks blocks={LAYOUT} />);

    expect(screen.getByRole('link', { name: 'Request a quote' })).toHaveAttribute('href', '/quote');
  });

  it('renders the hero as the page h1', () => {
    render(<RenderBlocks blocks={LAYOUT} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(heroExample.heading);
  });

  it('gives the hero the landing spotlight only when told the page is the landing page', () => {
    const { unmount } = render(<RenderBlocks blocks={[heroExample]} landing />);
    const landing = screen.getByRole('heading', { level: 1 }).parentElement?.className.includes('before:inset-[-50%]');
    unmount();
    render(<RenderBlocks blocks={[heroExample]} />);

    expect([
      landing,
      screen.getByRole('heading', { level: 1 }).parentElement?.className.includes('before:w-144'),
    ]).toEqual([true, true]);
  });

  // The About page: a profile straight after the hero lifts its photo over the
  // band, and the band ends sooner for it. Decided by the layout order alone.
  it('lifts a profile over the hero it follows', () => {
    render(<RenderBlocks blocks={[heroExample, profileExample]} />);

    expect([
      screen.getByRole('heading', { level: 1 }).closest('section')?.firstElementChild?.classList.contains('md:pb-20'),
      screen.getByText('Headshot').parentElement?.classList.contains('md:-mt-14'),
    ]).toEqual([true, true]);
  });

  it('leaves a profile that does not follow the hero where it is', () => {
    render(<RenderBlocks blocks={[heroExample, richTextExample, profileExample]} />);

    expect([
      screen.getByRole('heading', { level: 1 }).closest('section')?.firstElementChild?.classList.contains('md:pb-18'),
      screen.getByText('Headshot').parentElement?.classList.contains('md:-mt-14'),
    ]).toEqual([true, false]);
  });

  it('renders the self-contained blocks too', () => {
    render(<RenderBlocks blocks={LAYOUT} />);

    expect([
      screen.getByRole('table', { name: comparisonTableExample.heading }),
      screen.getByText("If you ever need payments, accounts or a store, we've built harder things than that."),
      screen.getByText('< 2s'),
      screen.getByText('10+ years building for Cisco, Centene and NCR.'),
    ]).toHaveLength(4);
  });

  it('still renders a block that has no id yet', () => {
    render(<RenderBlocks blocks={[statRowExample]} />);

    expect(screen.getByText('< 2s')).toBeInTheDocument();
  });

  it('renders nothing for an empty layout', () => {
    const { container } = render(<RenderBlocks blocks={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});

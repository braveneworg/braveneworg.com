/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { exampleCaseStudies, exampleTestimonial } from '@/components/blocks/example-docs';
import type { CaseStudy } from '@/payload-types';
import { paragraphs } from '@/seed/lexical';

import { CaseStudyDetail } from './case-study-detail';

const NCPS = exampleCaseStudies[0] as CaseStudy;

describe('CaseStudyDetail', () => {
  it('names the client in the page h1', () => {
    render(<CaseStudyDetail caseStudy={NCPS} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('North Carolina Pro Services');
  });

  it('introduces the client as a case study on the navy band', () => {
    render(<CaseStudyDetail caseStudy={NCPS} />);

    expect(screen.getByText('Case study · North Carolina Pro Services').closest('section')).toHaveClass('bg-ink');
  });

  it('holds a phone-shaped slot until the client supplies a screenshot', () => {
    render(<CaseStudyDetail caseStudy={NCPS} />);

    expect(screen.getByText('Phone screenshot')).toHaveClass('aspect-[1/2]');
  });

  // The live site link captions the phone screenshot: it stands in the phone's
  // column, below the frame, at every width.
  it('names the live site below the phone screenshot, linked to it in a new tab', () => {
    render(<CaseStudyDetail caseStudy={NCPS} />);

    const link = screen.getByRole('link', { name: 'Visit ncpsweb.com (opens in a new tab)' });
    const slot = screen.getByText('Phone screenshot');

    expect([
      link.getAttribute('href'),
      link.parentElement === slot.parentElement,
      Boolean(slot.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING),
    ]).toEqual(['https://ncpsweb.com', true, true]);
  });

  // The same band as every other inner page: the accent glow, the signal rings, and the white wedge that ends it
  // on a diagonal, clipped at the sides so the headline's spotlight never widens the page.
  it('ends the band on the angled edge, with the glow and the rings of the other heroes', () => {
    render(<CaseStudyDetail caseStudy={NCPS} />);

    expect(screen.getByRole('heading', { level: 1 }).closest('section')).toHaveClass(
      'band-glow',
      'band-rings',
      'band-wedge',
      'overflow-x-clip'
    );
  });

  // The screenshot is what a case study is about, so the phone shows on a phone too, where other heroes hide it.
  it('shows the phone at every width', () => {
    render(<CaseStudyDetail caseStudy={NCPS} />);

    const column = screen.getByText('Phone screenshot').parentElement;

    expect([column?.classList.contains('flex'), column?.classList.contains('hidden')]).toEqual([true, false]);
  });

  // The frame crosses the angled edge as it does on Services: the band ends 128px above the frame's foot at every
  // width, and leaves that white, the 36px of the live site link under the frame and 40px more below itself.
  it('hangs the phone past the angled edge onto white the band leaves below', () => {
    render(<CaseStudyDetail caseStudy={NCPS} />);

    const column = screen.getByText('Phone screenshot').parentElement;
    const band = screen.getByRole('heading', { level: 1 }).closest('section');

    expect([
      ...['relative', 'z-10', '-mb-55', 'md:-mb-59', 'md:self-end'].map((name) => column?.classList.contains(name)),
      band?.classList.contains('mb-51'),
    ]).toEqual([true, true, true, true, true, true]);
  });

  it('hangs the phone no further when the case study names no site', () => {
    render(<CaseStudyDetail caseStudy={{ ...NCPS, website: null }} />);

    const column = screen.getByText('Phone screenshot').parentElement;
    const band = screen.getByRole('heading', { level: 1 }).closest('section');

    expect([
      ...['-mb-46', 'md:-mb-50'].map((name) => column?.classList.contains(name)),
      band?.classList.contains('mb-42'),
    ]).toEqual([true, true, true]);
  });

  it('shows the phone alone when the case study names no site', () => {
    render(<CaseStudyDetail caseStudy={{ ...NCPS, website: null }} />);

    expect(screen.queryByRole('link', { name: /opens in a new tab/ })).not.toBeInTheDocument();
  });

  it('says what the business needed and what was built', () => {
    render(<CaseStudyDetail caseStudy={NCPS} />);

    expect([
      screen.getByRole('region', { name: 'What they needed' }).textContent,
      screen.getByRole('list', { name: 'What was built' }).children.length,
    ]).toEqual(['What they neededLeads for remodeling jobs, and trust for high-ticket work.', 5]);
  });

  it('shows no numbers section until there are real numbers', () => {
    render(<CaseStudyDetail caseStudy={NCPS} />);

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows before-and-after numbers once they exist', () => {
    render(
      <CaseStudyDetail
        caseStudy={{ ...NCPS, metrics: [{ label: 'Mobile Lighthouse score', before: '41', after: '98' }] }}
      />
    );

    expect(screen.getByRole('row', { name: /Mobile Lighthouse score/ })).toHaveTextContent(
      'Mobile Lighthouse score4198'
    );
  });

  it('shows a dash where there is no before number', () => {
    render(<CaseStudyDetail caseStudy={{ ...NCPS, metrics: [{ label: 'Quote requests', after: '12 a month' }] }} />);

    expect(screen.getByRole('row', { name: /Quote requests/ })).toHaveTextContent('Quote requests—12 a month');
  });

  it('quotes the owner once there is a testimonial', () => {
    render(<CaseStudyDetail caseStudy={{ ...NCPS, testimonials: [exampleTestimonial] }} />);

    expect(screen.getByRole('blockquote')).toHaveTextContent('Sample quote.');
  });

  it('shows the case study image once the client supplies one', () => {
    render(
      <CaseStudyDetail
        caseStudy={{
          ...NCPS,
          heroImage: {
            id: 'm1',
            alt: 'NCPS on a phone',
            url: '/api/media/file/ncps.png',
            width: 1200,
            height: 800,
            createdAt: '',
            updatedAt: '',
          },
        }}
      />
    );

    expect(screen.getByRole('img', { name: 'NCPS on a phone' })).toBeInTheDocument();
  });

  it('renders the write-up when there is one', () => {
    render(<CaseStudyDetail caseStudy={{ ...NCPS, content: paragraphs('The full story.') }} />);

    expect(screen.getByText('The full story.')).toBeInTheDocument();
  });

  it('copes with a case study that has no website or build list', () => {
    render(<CaseStudyDetail caseStudy={{ ...NCPS, website: null, built: null, needs: null }} />);

    expect(screen.queryByRole('link', { name: /^Visit/ })).not.toBeInTheDocument();
  });
});

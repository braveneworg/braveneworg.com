/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { CaseStudyTeaser } from './case-study-teaser';
import { caseStudyTeaserExample } from './case-study-teaser.example';
import { exampleCaseStudies } from './example-docs';

describe('CaseStudyTeaser', () => {
  it('names the client', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} />);

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('North Carolina Pro Services');
  });

  it('names the region by its heading, the eyebrow of the card', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} />);

    expect(screen.getByRole('region', { name: 'Case study · Home services' })).toBeInTheDocument();
  });

  it('links the full case study by name', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} />);

    expect(screen.getByRole('link', { name: 'Read the North Carolina Pro Services case study' })).toHaveAttribute(
      'href',
      '/work/north-carolina-pro-services'
    );
  });

  // The phone is lifted over the band's edge, so the live site link stands with
  // the text, after the case study button, not under the frame.
  it('names the live site beside the case study link, opened in a new tab', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} />);

    const link = screen.getByRole('link', { name: 'Visit ncpsweb.com (opens in a new tab)' });
    const caseStudyLink = screen.getByRole('link', { name: /case study$/ });

    expect([
      link.getAttribute('href'),
      link.parentElement === caseStudyLink.parentElement,
      Boolean(caseStudyLink.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING),
    ]).toEqual(['https://ncpsweb.com', true, true]);
  });

  it('shows the case study link alone when the case study names no site', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} caseStudy={{ ...exampleCaseStudies[0], website: null }} />);

    expect(screen.getAllByRole('link').map(({ textContent }) => textContent)).toEqual([
      'Read the North Carolina Pro Services case study →',
    ]);
  });

  it('holds a phone-shaped screenshot slot until the client supplies one', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} />);

    expect(screen.getByText('Phone screenshot')).toHaveClass('aspect-[1/2]');
  });

  // The chosen board's band: full-bleed paper between hairlines, the phone lifted over its top edge.
  it('is a paper band with the phone breaking its top edge', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} />);

    const slot = screen.getByText('Phone screenshot').parentElement;

    expect([
      screen.getByRole('region').classList.contains('bg-paper'),
      screen.getByRole('region').classList.contains('border-y'),
      slot?.classList.contains('-mt-14'),
      slot?.classList.contains('shadow-lift'),
    ]).toEqual([true, true, true, true]);
  });

  it('draws the glyph before the heading when one is set', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} />);

    expect(screen.getByRole('heading', { level: 2 }).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  // 3e · 2: the eyebrow is the darker orange, 4.8:1 on the paper band.
  it('sets the eyebrow in the darker orange', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveClass('text-orange-deep');
  });

  it('draws no glyph without one', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} icon={null} />);

    expect(screen.getByRole('heading', { level: 2 }).querySelector('svg')).toBeNull();
  });

  it('shows the case study image once there is one', () => {
    render(
      <CaseStudyTeaser
        {...caseStudyTeaserExample}
        caseStudy={{
          ...exampleCaseStudies[0],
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

    expect(screen.getByRole('img', { name: 'NCPS on a phone' })).toHaveClass('object-cover', 'object-top');
  });

  it('leaves what was built to the case study page', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} />);

    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('renders nothing when the case study was not populated', () => {
    const { container } = render(<CaseStudyTeaser blockType="caseStudyTeaser" heading="Work" caseStudy="id-only" />);

    expect(container).toBeEmptyDOMElement();
  });
});

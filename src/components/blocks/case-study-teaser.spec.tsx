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

  it('holds a phone-shaped screenshot slot until the client supplies one', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} />);

    expect(screen.getByText('Phone screenshot')).toHaveClass('aspect-[5/9]');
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

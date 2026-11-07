import { render, screen } from '@testing-library/react';

import { CaseStudyTeaser } from './case-study-teaser';
import { caseStudyTeaserExample } from './case-study-teaser.example';
import { exampleCaseStudies } from './example-docs';

describe('CaseStudyTeaser', () => {
  it('names the client', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} />);

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('North Carolina Pro Services');
  });

  it('links the full case study by name', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} />);

    expect(screen.getByRole('link', { name: 'Read the North Carolina Pro Services case study' })).toHaveAttribute(
      'href',
      '/work/north-carolina-pro-services'
    );
  });

  it('holds the screenshot slot until the client supplies one', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} />);

    expect(screen.getByText('(image coming soon)', { exact: false })).toBeInTheDocument();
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

    expect(screen.getByRole('img', { name: 'NCPS on a phone' })).toBeInTheDocument();
  });

  it('leaves out the built list when it is empty', () => {
    render(<CaseStudyTeaser {...caseStudyTeaserExample} caseStudy={{ ...exampleCaseStudies[0], built: [] }} />);

    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('renders nothing when the case study was not populated', () => {
    const { container } = render(<CaseStudyTeaser blockType="caseStudyTeaser" heading="Work" caseStudy="id-only" />);

    expect(container).toBeEmptyDOMElement();
  });
});

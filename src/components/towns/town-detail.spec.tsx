import { render, screen } from '@testing-library/react';

import { exampleCaseStudies, exampleServices, exampleTowns } from '@/components/blocks/example-docs';
import type { Town } from '@/payload-types';

import { TownDetail } from './town-detail';

const town = (slug: string): Town => {
  const found = exampleTowns.find((candidate) => candidate.slug === slug);

  if (found === undefined) {
    throw new Error(`no example town ${slug}`);
  }

  return found;
};

const CARY: Town = { ...town('cary'), caseStudies: exampleCaseStudies };

const renderTown = (subject: Town): void => {
  render(<TownDetail town={subject} services={exampleServices} towns={exampleTowns} />);
};

describe('TownDetail', () => {
  it('leads with the town headline as the h1', () => {
    renderTown(CARY);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Websites that bring Cary service businesses more calls.'
    );
  });

  it('shows the featured packages', () => {
    renderTown(CARY);

    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(
      expect.arrayContaining(['Launch Site', 'Rebuild', 'Growth Site'])
    );
  });

  it('shows local proof where it exists', () => {
    renderTown(CARY);

    expect(screen.getByRole('region', { name: 'Work near Cary' })).toHaveTextContent('North Carolina Pro Services');
  });

  it('shows no local proof section for a town without any', () => {
    renderTown(town('wake-forest'));

    expect(screen.queryByRole('region', { name: /^Work near/ })).not.toBeInTheDocument();
  });

  it('links the other towns, not this one', () => {
    renderTown(CARY);

    expect(screen.queryByRole('link', { name: 'Cary' })).not.toBeInTheDocument();
  });

  it('ends with the audit CTA', () => {
    renderTown(CARY);

    expect(screen.getAllByRole('link', { name: 'Get a free website audit' }).at(-1)).toHaveAttribute('href', '/audit');
  });
});

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { exampleCaseStudies, exampleServices, exampleTowns } from '@/components/blocks/example-docs';
import type { Town } from '@/payload-types';
import { paragraphs } from '@/seed/lexical';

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

  // What is the town's own comes first: the packages and the proof are the same on every town's page.
  it("puts the town's own band straight after the hero, before the packages", () => {
    renderTown({ ...CARY, localHeading: 'From Academy Street to Amberly', localBody: paragraphs('Cary grew west.') });

    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)
        .slice(0, 2)
    ).toEqual(['From Academy Street to Amberly', 'Packages']);
  });

  it('has no band of its own for a town with no copy and no photographs', () => {
    renderTown({ ...CARY, localHeading: null, localBody: null, photos: [] });

    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent('Packages');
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

    expect(screen.getAllByRole('link', { name: 'Request a website audit' }).at(-1)).toHaveAttribute('href', '/audit');
  });
});

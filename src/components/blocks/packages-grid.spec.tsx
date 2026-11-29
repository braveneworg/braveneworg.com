/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen, within } from '@testing-library/react';

import type { Service } from '@/payload-types';

import { exampleServices } from './example-docs';
import { PackagesGrid } from './packages-grid';
import { packagesGridExample } from './packages-grid.example';

const service = (slug: string): Service => {
  const found = exampleServices.find((candidate) => candidate.slug === slug);

  if (found === undefined) {
    throw new Error(`no example service ${slug}`);
  }

  return found;
};

describe('PackagesGrid', () => {
  it('shows one row per service, titled with a link to its page', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(
      screen
        .getAllByRole('heading', { level: 3 })
        .map((heading) => within(heading).getByRole('link').getAttribute('href'))
    ).toEqual(['/services/launch-site', '/services/rebuild', '/services/growth-site']);
  });

  // Owner rule (2026-11-15): a heading that is a link is blue, underlined only under the pointer, and ends in an arrow.
  it('draws each title as a heading link: blue, underlined only under the pointer', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(
      screen
        .getAllByRole('heading', { level: 3 })
        .map((heading) => within(heading).getByRole('link').classList)
        .map((classList) => [
          classList.contains('text-accent'),
          classList.contains('underline'),
          classList.contains('hover:underline'),
        ])
    ).toEqual(Array.from({ length: 3 }, () => [true, false, true]));
  });

  it('closes each title link with an arrow', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(
      screen
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.querySelector('a svg.lucide-arrow-right') !== null)
    ).toEqual([true, true, true]);
  });

  // The chosen board draws each package with its glyph in place of a number, on the paper band.
  it('draws each package glyph in place of its number', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(
      screen
        .getAllByRole('listitem')
        .map((item) => [item.querySelector('svg') !== null, /^\d/.test(item.textContent ?? '')])
    ).toEqual([
      [true, false],
      [true, false],
      [true, false],
    ]);
  });

  it('sits on the paper band', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(screen.getByRole('region')).toHaveClass('bg-paper');
  });

  it('numbers the packages in order when the owner gave them no glyph', () => {
    render(
      <PackagesGrid
        {...packagesGridExample}
        services={exampleServices.filter(({ featured }) => featured).map((s) => ({ ...s, icon: null }))}
      />
    );

    expect(screen.getAllByRole('listitem').map((item) => item.textContent?.charAt(0))).toEqual(['1', '2', '3']);
  });

  it('draws the glyph before the note', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(screen.getByText(/^Every site can stay on a Care Plan/).querySelector('svg')).not.toBeNull();
  });

  // 3e · 2: the marks are orange; the prices and the title links stay the accent.
  it('draws the note’s glyph in the darker orange', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(screen.getByText(/^Every site can stay on a Care Plan/).querySelector('svg')).toHaveClass(
      'text-orange-deep'
    );
  });

  it('draws each package glyph in the darker orange on a pale orange square', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(screen.getAllByRole('listitem')[0]?.firstElementChild).toHaveClass('bg-orange-soft', 'text-orange-deep');
  });

  it('keeps each price in the accent', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(screen.getByText(/^from \$4,500/)).toHaveClass('text-accent');
  });

  it('shows each price with its timeline', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(screen.getAllByText(/^from \$/).map((node) => node.textContent)).toEqual([
      'from $4,500 · 3 weeks',
      'from $8,500 · 4–6 weeks',
      'from $14,000 · 6–8 weeks',
    ]);
  });

  // On a phone the price shares the title row and has no room for the
  // timeline, so the summary ends with it there, as in the design.
  it('ends the summary with the timeline for a phone', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(screen.getByText(/^Everything in Launch/)).toHaveTextContent(/revisions\. 4–6 weeks\.$/);
  });

  it('lists tiers for a plan that has them', () => {
    render(<PackagesGrid blockType="packagesGrid" heading="Care" services={[service('care-plan')]} />);

    expect(screen.getByRole('list', { name: 'Care Plan tiers' })).toHaveTextContent(
      'Essential$149/moPlus$299/mo5 hrs, priority response'
    );
  });

  it('tags a highlighted package and numbers it in the accent', () => {
    render(
      <PackagesGrid
        blockType="packagesGrid"
        heading="Packages"
        services={[{ ...service('rebuild'), icon: null, highlight: 'Most chosen' }]}
      />
    );

    expect([screen.getByRole('heading', { level: 3 }).textContent, screen.getByText('1').className]).toEqual([
      'Rebuild · Most chosen',
      expect.stringContaining('bg-accent'),
    ]);
  });

  // Hovering (or focusing) a title turns its glyph or number the title's hover colour.
  it('lights the number in the accent while its title is hovered or focused', () => {
    render(
      <PackagesGrid
        {...packagesGridExample}
        services={[
          { ...service('launch-site'), icon: null },
          { ...service('rebuild'), icon: null },
        ]}
      />
    );

    const number = screen.getByText('2');

    expect([
      number.closest('li')?.className.includes('group/row'),
      number.className.includes('group-has-[a:hover]/row:bg-accent'),
      number.className.includes('group-has-[a:focus-visible]/row:bg-accent'),
    ]).toEqual([true, true, true]);
  });

  it('numbers an ordinary package in navy', () => {
    render(
      <PackagesGrid
        {...packagesGridExample}
        services={[
          { ...service('launch-site'), icon: null },
          { ...service('rebuild'), icon: null },
        ]}
      />
    );

    expect(screen.getByText('2')).toHaveClass('bg-ink');
  });

  it('lights the glyph in the accent while its title is hovered', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(screen.getAllByRole('listitem')[0]?.firstElementChild?.className).toEqual(
      expect.stringContaining('group-has-[a:hover]/row:bg-accent')
    );
  });

  it('skips services the read did not populate', () => {
    render(<PackagesGrid blockType="packagesGrid" heading="Packages" services={['unpopulated-id']} />);

    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
  });

  it('links the section CTA', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(screen.getByRole('link', { name: 'See every package' })).toHaveAttribute('href', '/services');
  });

  it('shows the intro under the heading when there is one', () => {
    render(<PackagesGrid {...packagesGridExample} intro="Fixed prices. No hourly work." />);

    expect(screen.getByText('Fixed prices. No hourly work.')).toBeInTheDocument();
  });

  it('closes with the note when there is one', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(screen.getByText(/^Every site can stay on a Care Plan/)).toBeInTheDocument();
  });

  it('leaves the note out when there is none', () => {
    render(<PackagesGrid {...packagesGridExample} note={null} />);

    expect(screen.queryByText(/Care Plan/)).not.toBeInTheDocument();
  });
});

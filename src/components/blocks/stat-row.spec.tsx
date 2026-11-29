/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { StatRow } from './stat-row';
import { statRowExample } from './stat-row.example';

describe('StatRow', () => {
  it('pairs each value with its label', () => {
    render(<StatRow {...statRowExample} />);

    expect(screen.getAllByRole('definition').map((node) => node.textContent)).toEqual(['< 2s', 'AA', '24/7', 'Local']);
  });

  it('labels each value', () => {
    render(<StatRow {...statRowExample} />);

    expect(screen.getAllByRole('term').map((node) => node.textContent)).toEqual([
      'to load on a phone',
      'WCAG 2.2 accessible, every page',
      'monitored, backed up, patched',
      // An outside link: a screen reader hears where it opens.
      'found in Google Maps (opens in a new tab)',
    ]);
  });

  // The chosen board's strip: each stat on a hairline, its icon in the accent over the value in ink.
  it('draws each stat on a hairline with its icon over the value in ink', () => {
    render(<StatRow {...statRowExample} />);

    const [value] = screen.getAllByRole('definition');
    const cell = value?.parentElement;

    expect([
      value?.className.includes('text-ink'),
      cell?.className.includes('border-t'),
      cell?.querySelector('svg')?.getAttribute('aria-hidden'),
    ]).toEqual([true, true, 'true']);
  });

  // 3e · 2: the icons are the darker orange, 5.2:1 on white.
  it('draws each icon in the darker orange', () => {
    render(<StatRow {...statRowExample} />);

    expect(
      screen
        .getAllByRole('definition')
        .map((value) => value.querySelector('svg')?.classList.contains('text-orange-deep'))
    ).toEqual(statRowExample.stats.map(() => true));
  });

  it('links a label that has an address', () => {
    render(<StatRow {...statRowExample} />);

    expect(screen.getByRole('link', { name: /^found in Google Maps/ })).toHaveAttribute(
      'href',
      statRowExample.stats[3]?.href
    );
  });

  it('leaves a label without an address as plain text', () => {
    render(<StatRow {...statRowExample} />);

    expect(screen.queryByRole('link', { name: 'to load on a phone' })).not.toBeInTheDocument();
  });

  it('clears the phone that overlaps the hero edge above it from md up', () => {
    render(<StatRow {...statRowExample} />);

    expect(screen.getAllByRole('definition')[0]?.closest('section')).toHaveClass('md:pt-18');
  });

  it('draws no icon for a stat without one', () => {
    render(<StatRow blockType="statRow" stats={[{ value: '3', label: 'weeks' }]} />);

    expect(screen.getByRole('definition').parentElement?.querySelector('svg')).toBeNull();
  });
});

/** What a link shows of where it opens: its target, its `rel`, how many up-right arrows. */
const opening = (anchor: HTMLElement): (string | number | null)[] => [
  anchor.getAttribute('target'),
  anchor.getAttribute('rel'),
  anchor.querySelectorAll('svg.lucide-arrow-up-right').length,
];

// Owner rule (2026-11-21): an outside link opens in a new tab and ends in the up-right arrow.
describe('StatRow with a linked label', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
  });

  it('opens a label’s outside link in a new tab, closed by the arrow', () => {
    render(<StatRow {...statRowExample} />);

    expect(opening(screen.getByRole('link', { name: 'found in Google Maps (opens in a new tab)' }))).toEqual([
      '_blank',
      'noopener',
      1,
    ]);
  });

  it('keeps a label linked to a page of this site in this tab', () => {
    render(<StatRow blockType="statRow" stats={[{ value: '3', label: 'packages', href: '/services' }]} />);

    expect(opening(screen.getByRole('link', { name: 'packages' }))).toEqual([null, null, 0]);
  });
});

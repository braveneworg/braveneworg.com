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
      'found in Google Maps',
    ]);
  });

  it('draws each stat as a tint card with its value in the accent', () => {
    render(<StatRow {...statRowExample} />);

    const [value] = screen.getAllByRole('definition');

    expect([value?.className.includes('text-accent'), value?.parentElement?.className.includes('bg-tint')]).toEqual([
      true,
      true,
    ]);
  });
});

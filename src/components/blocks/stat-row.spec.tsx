import { render, screen } from '@testing-library/react';

import { StatRow } from './stat-row';
import { statRowExample } from './stat-row.example';

describe('StatRow', () => {
  it('pairs each value with its label', () => {
    render(<StatRow {...statRowExample} />);

    expect(screen.getAllByRole('definition').map((node) => node.textContent)).toEqual([
      'Under 2 seconds',
      'Accessible',
      'Secure',
      'Local',
    ]);
  });

  it('labels each value', () => {
    render(<StatRow {...statRowExample} />);

    expect(screen.getAllByRole('term').map((node) => node.textContent)).toEqual([
      'to load on a phone',
      'works for customers with disabilities',
      "won't get hacked or go down",
      'shows up in local Google results',
    ]);
  });
});

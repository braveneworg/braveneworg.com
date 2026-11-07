import { render, screen } from '@testing-library/react';

import { ComparisonTable } from './comparison-table';
import { comparisonTableExample } from './comparison-table.example';

describe('ComparisonTable', () => {
  it('captions the table with the block heading', () => {
    render(<ComparisonTable {...comparisonTableExample} />);

    expect(screen.getByRole('table', { name: comparisonTableExample.heading })).toBeInTheDocument();
  });

  it('heads every column', () => {
    render(<ComparisonTable {...comparisonTableExample} />);

    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(comparisonTableExample.columns);
  });

  it('heads every row with its label', () => {
    render(<ComparisonTable {...comparisonTableExample} />);

    expect(screen.getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual(
      comparisonTableExample.rows.map(({ label }) => label)
    );
  });

  it('lines each value up under its column', () => {
    render(<ComparisonTable {...comparisonTableExample} />);

    expect(screen.getByRole('row', { name: /^Rebuild/ })).toHaveTextContent('Rebuildfrom $8,5004–6 weeks');
  });
});

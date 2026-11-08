import { render, screen } from '@testing-library/react';

import { Badge } from './badge';

describe('Badge', () => {
  it('renders its label on the tint background', () => {
    render(<Badge>3 weeks</Badge>);

    expect(screen.getByText('3 weeks')).toHaveClass('bg-tint');
  });

  it('has the same soft corners as every chip in the design', () => {
    render(<Badge>3 weeks</Badge>);

    expect(screen.getByText('3 weeks')).toHaveClass('rounded-md');
  });
});

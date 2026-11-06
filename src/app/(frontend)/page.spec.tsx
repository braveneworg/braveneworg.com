import { render, screen } from '@testing-library/react';

import Home from './page';

describe('Home (placeholder)', () => {
  it('names the business in the page heading', () => {
    render(<Home />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Brave New Org');
  });

  it('states the business-plan headline', () => {
    render(<Home />);

    expect(screen.getByText('Websites that bring Triangle service businesses more calls.')).toBeInTheDocument();
  });
});

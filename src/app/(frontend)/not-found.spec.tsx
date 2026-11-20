import { render, screen } from '@testing-library/react';

import NotFound from './not-found';

describe('Not found page', () => {
  it('says the page was not found', () => {
    render(<NotFound />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Page not found');
  });

  // 3e · 2: an eyebrow on white is the darker orange.
  it('sets the 404 eyebrow in the darker orange', () => {
    render(<NotFound />);

    expect(screen.getByText('404')).toHaveClass('text-orange-deep');
  });

  it('offers a way home and the audit', () => {
    render(<NotFound />);

    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/', '/services', '/audit']);
  });
});

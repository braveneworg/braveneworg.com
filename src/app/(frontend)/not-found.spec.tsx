import { render, screen } from '@testing-library/react';

import NotFound from './not-found';

describe('Not found page', () => {
  it('says the page was not found', () => {
    render(<NotFound />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Page not found');
  });

  it('offers a way home and the audit', () => {
    render(<NotFound />);

    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/', '/services', '/audit']);
  });
});

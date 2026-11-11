import { render, screen } from '@testing-library/react';

import { OG_SIZE, OgCard } from './og-card';

describe('OgCard', () => {
  it('shows the title and the section it belongs to', () => {
    render(<OgCard eyebrow="Services" title="Launch Site" />);

    expect([screen.getByText('Launch Site').textContent, screen.getByText('Services').textContent]).toEqual([
      'Launch Site',
      'Services',
    ]);
  });

  it('signs every card with the business name', () => {
    render(<OgCard eyebrow="Work" title="North Carolina Pro Services" />);

    expect(screen.getByText('Brave New Org, LLC')).toBeInTheDocument();
  });

  it('is sized for Open Graph', () => {
    expect(OG_SIZE).toEqual({ width: 1200, height: 630 });
  });
});

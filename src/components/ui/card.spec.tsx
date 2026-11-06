import { render, screen } from '@testing-library/react';

import { Card } from './card';

describe('Card', () => {
  it('renders a bordered article by default', () => {
    render(<Card>Package</Card>);

    const card = screen.getByRole('article');

    expect([card.textContent, card.className.includes('border-line')]).toEqual(['Package', true]);
  });

  it('renders as a list item inside a list', () => {
    render(
      <ul>
        <Card as="li">Town</Card>
      </ul>
    );

    expect(screen.getByRole('listitem')).toHaveTextContent('Town');
  });
});

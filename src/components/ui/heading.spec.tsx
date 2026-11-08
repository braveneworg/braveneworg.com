import { render, screen } from '@testing-library/react';

import { Heading } from './heading';

describe('Heading', () => {
  it('renders an h2 by default', () => {
    render(<Heading>Packages</Heading>);

    expect(screen.getByRole('heading', { level: 2, name: 'Packages' })).toBeInTheDocument();
  });

  it('renders the level it is given, independent of its size', () => {
    render(
      <Heading level={1} size="md">
        Small h1
      </Heading>
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('text-2xl');
  });

  it('uses the display face', () => {
    render(<Heading level={3}>Card title</Heading>);

    expect(screen.getByRole('heading', { level: 3 })).toHaveClass('font-display');
  });

  // The Blueprint scale, phone size first and the desktop size from `md` up.
  it.each([
    ['display', 'text-38', 'md:text-56'],
    ['xl', 'text-28', 'md:text-40'],
    ['lg', 'text-26', 'md:text-4xl'],
    ['md', 'text-2xl', 'md:text-3xl'],
    ['feature', 'text-xl', 'md:text-32'],
    ['sm', 'text-19', 'md:text-2xl'],
  ] as const)('sizes the %s heading for a phone and a desktop', (size, phone, desktop) => {
    render(<Heading size={size}>Sized</Heading>);

    expect(screen.getByRole('heading')).toHaveClass(phone, desktop);
  });

  it('is the section size unless told otherwise', () => {
    render(<Heading>Section</Heading>);

    expect(screen.getByRole('heading')).toHaveClass('text-28');
  });

  it('passes an id through for aria-labelledby', () => {
    render(<Heading id="faq-heading">Questions</Heading>);

    expect(screen.getByRole('heading')).toHaveAttribute('id', 'faq-heading');
  });
});

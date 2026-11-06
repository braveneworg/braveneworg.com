import { render, screen } from '@testing-library/react';

import { Button } from './button';

describe('Button', () => {
  it('renders a link when given an href', () => {
    render(<Button href="/audit">Get a free website audit</Button>);

    expect(screen.getByRole('link', { name: 'Get a free website audit' })).toHaveAttribute('href', '/audit');
  });

  it('renders a button when given no href', () => {
    render(<Button type="submit">Send</Button>);

    expect(screen.getByRole('button', { name: 'Send' })).toHaveAttribute('type', 'submit');
  });

  it('defaults a plain button to type="button" so it never submits a form by accident', () => {
    render(<Button>Open</Button>);

    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('type', 'button');
  });

  it.each([
    ['primary', 'bg-accent'],
    ['secondary', 'border-ink'],
    ['ghost', 'underline-offset-4'],
  ] as const)('styles the %s variant', (variant, className) => {
    render(<Button variant={variant}>Label</Button>);

    expect(screen.getByRole('button')).toHaveClass(className);
  });

  it('merges a caller class', () => {
    render(
      <Button href="tel:+19195550100" className="w-full">
        Call
      </Button>
    );

    expect(screen.getByRole('link', { name: 'Call' })).toHaveClass('w-full');
  });
});

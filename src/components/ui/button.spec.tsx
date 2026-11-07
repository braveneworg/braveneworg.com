import { render, screen } from '@testing-library/react';

import { Button } from './button';

describe('Button', () => {
  it('renders a link when given an href', () => {
    render(<Button href="/audit">Request a website audit</Button>);

    expect(screen.getByRole('link', { name: 'Request a website audit' })).toHaveAttribute('href', '/audit');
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
    ['on-ink', 'border-ink-line'],
    ['ink', 'bg-ink'],
    ['white', 'bg-white'],
    ['ghost', 'underline-offset-4'],
  ] as const)('styles the %s variant', (variant, className) => {
    render(<Button variant={variant}>Label</Button>);

    expect(screen.getByRole('button')).toHaveClass(className);
  });

  // The design's three button heights: 44 in the header, 48 in cards and the
  // action bar, 52 on a phone and 56 on a desktop for the hero and the band.
  it.each([
    ['sm', 'min-h-11'],
    ['md', 'min-h-12'],
    ['lg', 'min-h-13'],
  ] as const)('sizes the %s button', (size, className) => {
    render(<Button size={size}>Label</Button>);

    expect(screen.getByRole('button')).toHaveClass(className);
  });

  it('grows the large button from md up', () => {
    render(<Button size="lg">Label</Button>);

    expect(screen.getByRole('button')).toHaveClass('md:min-h-14');
  });

  it('is set in the text face, like every button in the design', () => {
    render(<Button>Label</Button>);

    const button = screen.getByRole('button');

    expect([button.classList.contains('font-text'), button.classList.contains('font-display')]).toEqual([true, false]);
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

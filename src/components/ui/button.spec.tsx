/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
    ['audit', 'bg-orange'],
  ] as const)('styles the %s variant', (variant, className) => {
    render(<Button variant={variant}>Label</Button>);

    expect(screen.getByRole('button')).toHaveClass(className);
  });

  // Owner's pick, 3e · 1: orange has one job among the buttons, the audit.
  // Navy on the orange is 5.5:1; white on it is 2.8:1 and is never used.
  it('sets the audit button in navy on the orange', () => {
    render(<Button variant="audit">Request the audit</Button>);

    const button = screen.getByRole('button');

    expect([button.classList.contains('text-ink'), button.classList.contains('text-white')]).toEqual([true, false]);
  });

  // Hovering lightens it (7.5:1): navy on a darker orange would fall under 4.5:1.
  it('lightens the audit button under the pointer', () => {
    render(<Button variant="audit">Request the audit</Button>);

    expect(screen.getByRole('button')).toHaveClass('hover:bg-orange-light');
  });

  it.each([
    ['no variant', undefined],
    ['the white of the accent band', 'white'],
    ['the outline of a navy band', 'on-ink'],
    ['the secondary outline', 'secondary'],
  ] as const)('draws a link to the audit page in the orange, given %s', (_name, variant) => {
    render(
      <Button href="/audit" variant={variant}>
        Request a website audit
      </Button>
    );

    expect(screen.getByRole('link')).toHaveClass('bg-orange', 'text-ink');
  });

  it('drops the given variant’s own fill from a link to the audit page', () => {
    render(
      <Button href="/audit" variant="white">
        Request a website audit
      </Button>
    );

    expect(screen.getByRole('link')).not.toHaveClass('bg-white');
  });

  it.each([
    ['another page', '/services'],
    ['the pay page under the audit', '/audit/pay/abc'],
    ['a phone number', 'tel:+19195550100'],
    ['another site', 'https://www.linkedin.com/in/mkelley33/'],
  ])('keeps the accent on a primary link to %s', (_name, href) => {
    render(<Button href={href}>Go</Button>);

    const link = screen.getByRole('link');

    expect([link.classList.contains('bg-accent'), link.classList.contains('bg-orange')]).toEqual([true, false]);
  });

  it('keeps the accent on a button that is not a link', () => {
    render(<Button type="submit">Send</Button>);

    expect(screen.getByRole('button')).toHaveClass('bg-accent');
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

// Owner rule (2026-11-21): an outside link opens in a new tab and ends in the up-right arrow, wherever it is drawn.
describe('Button to an outside link', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
  });

  const renderOutside = (): HTMLElement => {
    render(
      <Button href="https://www.linkedin.com/in/someone" variant="on-ink">
        LinkedIn
      </Button>
    );

    return screen.getByRole('link');
  };

  it('opens in a new tab', () => {
    expect(renderOutside()).toHaveAttribute('target', '_blank');
  });

  it('tells a screen reader so after its label', () => {
    renderOutside();

    expect(screen.getByRole('link', { name: 'LinkedIn (opens in a new tab)' })).toBeInTheDocument();
  });

  it('ends in one up-right arrow', () => {
    expect(renderOutside().querySelectorAll('svg.lucide-arrow-up-right')).toHaveLength(1);
  });

  it('keeps the look of the variant it was given', () => {
    expect(renderOutside()).toHaveClass('border-ink-line', 'inline-flex');
  });

  it.each(['/services', 'https://braveneworg.com/audit', 'tel:+19195550100'])(
    'leaves %j in this tab, with no arrow',
    (href) => {
      render(<Button href={href}>Label</Button>);

      const link = screen.getByRole('link', { name: 'Label' });

      expect([link.getAttribute('target'), link.querySelector('svg')]).toEqual([null, null]);
    }
  );
});

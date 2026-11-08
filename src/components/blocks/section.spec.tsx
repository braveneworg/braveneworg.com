import { render, screen } from '@testing-library/react';

import { Section } from './section';

describe('Section', () => {
  it('is a region named by its heading', () => {
    render(
      <Section heading="Packages">
        <p>Content</p>
      </Section>
    );

    expect(screen.getByRole('region', { name: 'Packages' })).toHaveTextContent('Content');
  });

  it('sets the heading at the section size', () => {
    render(
      <Section heading="Packages">
        <p>Content</p>
      </Section>
    );

    expect(screen.getByRole('heading', { level: 2 })).toHaveClass('text-28', 'md:text-40');
  });

  it('shows the intro under the heading when there is one', () => {
    render(
      <Section heading="Packages" intro="Pick one.">
        <p>Content</p>
      </Section>
    );

    expect(screen.getByText('Pick one.')).toHaveClass('text-muted');
  });

  it('leaves the intro out when there is none', () => {
    render(
      <Section heading="Packages" intro={null}>
        <p>Content</p>
      </Section>
    );

    expect(screen.getByRole('region').querySelectorAll('p')).toHaveLength(1);
  });

  // The paper band of the chosen boards: full-bleed off-white between hairlines, spaced by its top margin.
  it('sits on the paper band with hairlines when asked', () => {
    render(
      <Section heading="Packages" surface="paper">
        <p>Content</p>
      </Section>
    );

    expect(screen.getByRole('region')).toHaveClass(
      'bg-paper',
      'border-y',
      'border-line',
      'mt-9',
      'md:mt-16',
      'pt-8',
      'md:pt-16'
    );
  });

  // The design spaces bands by their top padding alone; the footer's margin closes the page.
  it('opens with the design spacing and leaves the bottom to the next band', () => {
    render(
      <Section heading="Packages">
        <p>Content</p>
      </Section>
    );

    expect(screen.getByRole('region')).toHaveClass('pt-9', 'md:pt-18');
  });
});

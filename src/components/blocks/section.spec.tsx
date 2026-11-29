/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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

  // Straight after a hero whose phone hangs past the band's edge, the block starts under the band and its heading
  // stands to the left of the phone. `beside-hang` is what the hero looks for, and what reads the hang's size.
  it('stands beside a hanging phone when it follows one', () => {
    render(
      <Section heading="Packages">
        <p>Content</p>
      </Section>
    );

    expect(screen.getByRole('region')).toHaveClass('beside-hang');
  });

  // The heading and intro keep to the left of the phone's column, and hold the content below the phone's foot.
  // Neither does anything unless the block follows a hang: the sizes are unset everywhere else.
  it('keeps its heading clear of the hanging phone and its content below it', () => {
    render(
      <Section heading="Packages">
        <p>Content</p>
      </Section>
    );

    expect(screen.getByRole('heading', { level: 2 }).parentElement).toHaveClass(
      'max-w-3xl',
      'md:max-w-[min(48rem,calc(100%_-_var(--hang-column,0px)))]',
      'md:min-h-[calc(var(--hang-depth)_-_3.75rem)]'
    );
  });

  // The paper band's own 64px margin and 64px padding would put its heading below the fold of a laptop. Under a
  // hang it closes up to 24px of white and 40px of padding, from md up.
  it('closes the paper band up to the band whose phone hangs over it', () => {
    render(
      <Section heading="Packages" surface="paper">
        <p>Content</p>
      </Section>
    );

    expect(screen.getByRole('region')).toHaveClass('md:after-hang:mt-6', 'md:after-hang:pt-10');
  });
});

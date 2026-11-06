import { render, screen } from '@testing-library/react';

import { Hero } from './hero';
import { heroExample } from './hero.example';

describe('Hero', () => {
  it('is the page h1', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(heroExample.heading);
  });

  it('shows the subheading', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByText(heroExample.subheading ?? '')).toBeInTheDocument();
  });

  it('links the primary CTA', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByRole('link', { name: 'Get a free website audit' })).toHaveAttribute('href', '/audit');
  });

  it('renders no CTA links when none are set', () => {
    render(<Hero blockType="hero" heading="Services" />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows a populated image with its alt text', () => {
    render(
      <Hero
        {...heroExample}
        image={{
          id: 'm1',
          alt: 'A phone showing a fast site',
          url: '/api/media/file/hero.jpg',
          width: 1600,
          height: 1000,
          createdAt: '',
          updatedAt: '',
        }}
      />
    );

    expect(screen.getByRole('img', { name: 'A phone showing a fast site' })).toBeInTheDocument();
  });
});

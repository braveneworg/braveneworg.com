import { render, screen } from '@testing-library/react';

import type { Media } from '@/payload-types';

import { Profile } from './profile';
import { profileExample } from './profile.example';

const HEADSHOT: Media = {
  id: 'm1',
  alt: 'The engineer at a desk',
  url: '/api/media/file/headshot.jpg',
  width: 800,
  height: 1000,
  createdAt: '',
  updatedAt: '',
};

describe('Profile', () => {
  it('renders the text', () => {
    render(<Profile {...profileExample} />);

    expect(screen.getByText('10+ years building for Cisco, Centene and NCR.')).toBeInTheDocument();
  });

  it('holds the headshot slot until the owner supplies a photo', () => {
    render(<Profile {...profileExample} />);

    expect(screen.getByText('Headshot')).toHaveTextContent('Headshot (image coming soon)');
  });

  // Stacked on a phone; the photo stands beside the text from md up.
  it('puts the photo beside the text from md up', () => {
    render(<Profile {...profileExample} />);

    expect(screen.getByText('Headshot').parentElement?.parentElement).toHaveClass('md:flex-row');
  });

  // After the hero, the photo is lifted over the band's angled edge the way
  // the phone overlaps the home hero; the text starts below the band.
  it('lifts the photo over the band above when it follows the hero', () => {
    render(<Profile {...profileExample} lifted />);

    expect(screen.getByText('Headshot').parentElement).toHaveClass('relative', 'z-10', '-mt-6', 'md:-mt-14');
  });

  // From lg up the hero's phone hangs past the band's edge above the text, so
  // the text starts lower there to keep clear of it.
  it('starts the text clear of the hanging phone from lg up when it follows the hero', () => {
    render(<Profile {...profileExample} lifted />);

    expect(screen.getByText('Headshot').parentElement?.nextElementSibling).toHaveClass('md:pt-9', 'lg:pt-12');
  });

  it('spaces itself from the band above like any other block when nothing is lifted', () => {
    render(<Profile {...profileExample} />);

    expect([
      screen.getByText('Headshot').parentElement?.classList.contains('-mt-6'),
      screen.getByText('Headshot').closest('section')?.classList.contains('pt-9'),
    ]).toEqual([false, true]);
  });

  it('shows the uploaded headshot with its alt text', () => {
    render(<Profile {...profileExample} image={HEADSHOT} />);

    expect(screen.getByRole('img', { name: 'The engineer at a desk' })).toBeInTheDocument();
  });

  it('drops the slot once the photo is uploaded', () => {
    render(<Profile {...profileExample} image={HEADSHOT} />);

    expect(screen.queryByText('(image coming soon)', { exact: false })).not.toBeInTheDocument();
  });

  it('shows the text alone without an image or a placeholder', () => {
    render(<Profile {...profileExample} image={null} imagePlaceholder={null} />);

    expect([
      screen.queryByText('(image coming soon)', { exact: false }),
      screen.getByText('10+ years building for Cisco, Centene and NCR.'),
    ]).toEqual([null, expect.anything()]);
  });
});

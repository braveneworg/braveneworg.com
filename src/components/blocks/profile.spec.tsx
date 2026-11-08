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

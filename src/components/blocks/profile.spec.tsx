/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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

  // From md up a third of the hero's phone hangs past the band's edge, over the block's top right corner. The text
  // starts 32px below the hang, which it reads from the band. When nothing hangs there it starts 36px down, and
  // 48px from lg up.
  it('starts the text clear of the hanging phone when it follows the hero', () => {
    render(<Profile {...profileExample} lifted />);

    expect(screen.getByText('Headshot').parentElement?.nextElementSibling).toHaveClass(
      'md:pt-[calc(var(--hang-depth,0.25rem)_+_2rem)]',
      'lg:pt-[calc(var(--hang-depth,1rem)_+_2rem)]'
    );
  });

  // From xl up there is room for the text between the photo and the phone, so it starts beside the hang instead
  // of under it and keeps the phone's column clear on its right.
  it('stands the text beside the hanging phone from xl up', () => {
    render(<Profile {...profileExample} lifted />);

    expect(screen.getByText('Headshot').parentElement?.nextElementSibling).toHaveClass(
      'xl:pt-12',
      'xl:mr-[var(--hang-column,0px)]'
    );
  });

  it('reads the hang from the band it follows', () => {
    render(<Profile {...profileExample} lifted />);

    expect(screen.getByText('Headshot').closest('section')).toHaveClass('beside-hang');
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

  it('lifts the uploaded headshot over the band above too', () => {
    render(<Profile {...profileExample} image={HEADSHOT} lifted />);

    expect(screen.getByRole('img', { name: 'The engineer at a desk' }).parentElement).toHaveClass(
      'relative',
      'z-10',
      'md:-mt-14'
    );
  });

  // Straight after the hero the photo is above the fold, and on a phone it
  // is the largest thing there: fetched eagerly and first, never on scroll.
  it('loads a lifted headshot eagerly, ahead of everything else', () => {
    render(<Profile {...profileExample} image={HEADSHOT} lifted />);

    const img = screen.getByRole('img', { name: 'The engineer at a desk' });

    expect([img.getAttribute('loading'), img.getAttribute('fetchpriority')]).toEqual(['eager', 'high']);
  });

  it('loads a headshot further down the page lazily', () => {
    render(<Profile {...profileExample} image={HEADSHOT} />);

    const img = screen.getByRole('img', { name: 'The engineer at a desk' });

    expect([img.getAttribute('loading'), img.getAttribute('fetchpriority')]).toEqual(['lazy', 'auto']);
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

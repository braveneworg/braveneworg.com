/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { notFound } from 'next/navigation';

import { render, screen } from '@testing-library/react';

import { styleguideEnabled } from '@/lib/styleguide';

import StyleguidePage from './page';

vi.mock('@/lib/styleguide', () => ({ styleguideEnabled: vi.fn(() => true) }));

describe('Styleguide page', () => {
  it('renders the styleguide outside production', () => {
    render(<StyleguidePage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Styleguide' })).toBeInTheDocument();
  });

  it('is a 404 in production', () => {
    vi.mocked(styleguideEnabled).mockReturnValueOnce(false);
    vi.mocked(notFound).mockImplementationOnce(() => {
      throw new Error('NEXT_NOT_FOUND');
    });

    expect(() => StyleguidePage()).toThrow('NEXT_NOT_FOUND');
  });
});

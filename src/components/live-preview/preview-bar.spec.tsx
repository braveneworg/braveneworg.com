/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { PreviewBar } from './preview-bar';

describe('PreviewBar', () => {
  it('says the page shows a draft', () => {
    render(<PreviewBar />);

    expect(screen.getByRole('complementary', { name: 'Draft preview' })).toHaveTextContent('Previewing a draft');
  });

  it('leaves preview through the exit route', () => {
    render(<PreviewBar />);

    expect(screen.getByRole('button', { name: 'Exit preview' }).closest('form')).toHaveAttribute(
      'action',
      '/api/exit-preview'
    );
  });
});

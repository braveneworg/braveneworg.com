/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { Textarea } from './textarea';

describe('Textarea', () => {
  it('renders a multi-line text box', () => {
    render(<Textarea aria-label="What's bothering you?" name="message" />);

    expect(screen.getByRole('textbox', { name: "What's bothering you?" }).tagName).toBe('TEXTAREA');
  });

  it('starts at a comfortable height', () => {
    render(<Textarea aria-label="Message" />);

    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveClass('min-h-32');
  });
});

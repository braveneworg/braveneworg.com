/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { RichTextContent } from './rich-text';
import { richTextExample } from './rich-text.example';

describe('RichTextContent', () => {
  it('renders the rich text', () => {
    render(<RichTextContent {...richTextExample} />);

    expect(
      screen.getByText("If you ever need payments, accounts or a store, we've built harder things than that.")
    ).toBeInTheDocument();
  });
});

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

import { render, screen } from '@testing-library/react';

import { OtherChannels } from './other-channels';

describe('OtherChannels', () => {
  it('offers the public email and the phone number after a form’s error', () => {
    render(
      <p>
        <OtherChannels email="web@example.com" phone="(919) 555-0100" />
      </p>
    );

    expect(screen.getByRole('paragraph')).toHaveTextContent(
      'You can also email web@example.com or call (919) 555-0100.'
    );
  });

  it('links both, so a press writes or dials', () => {
    render(<OtherChannels email="web@example.com" phone="(919) 555-0100" />);

    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      'mailto:web@example.com',
      'tel:+19195550100',
    ]);
  });

  // The alert's text is red; an underline is what marks its links.
  it('underlines both links', () => {
    render(<OtherChannels email="web@example.com" phone="(919) 555-0100" />);

    expect(screen.getAllByRole('link').map((link) => link.classList.contains('underline'))).toEqual([true, true]);
  });
});

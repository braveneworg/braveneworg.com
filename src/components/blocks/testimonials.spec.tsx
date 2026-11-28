/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { Testimonials } from './testimonials';
import { testimonialsExample } from './testimonials.example';

describe('Testimonials', () => {
  it('quotes each testimonial', () => {
    render(<Testimonials {...testimonialsExample} />);

    expect(screen.getByRole('blockquote')).toHaveTextContent('Sample quote.');
  });

  it('credits who said it', () => {
    render(<Testimonials {...testimonialsExample} />);

    expect(screen.getByRole('figure')).toHaveTextContent('Sample client, Sample business');
  });

  it('renders nothing until there is a testimonial to show', () => {
    const { container } = render(<Testimonials blockType="testimonials" heading="Reviews" testimonials={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});

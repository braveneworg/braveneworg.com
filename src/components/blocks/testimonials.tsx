/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { populated } from '@/lib/populated';
import type { Testimonial, TestimonialsBlock } from '@/payload-types';

import { Section } from './section';

/** Renders nothing until a real testimonial exists. */
export const Testimonials = ({ heading, testimonials }: TestimonialsBlock) => {
  const quotes = populated<Testimonial>(testimonials);

  if (quotes.length === 0) {
    return null;
  }

  return (
    <Section heading={heading}>
      <ul className="grid gap-6 md:grid-cols-2">
        {quotes.map(({ id, quote, author, role, business }) => (
          <li key={id}>
            <figure className="bg-tint flex flex-col gap-4 rounded-lg p-5 md:p-6">
              <blockquote className="font-display text-ink text-xl font-semibold">{quote}</blockquote>
              <figcaption className="text-muted">{[author, role, business].filter(Boolean).join(', ')}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  );
};

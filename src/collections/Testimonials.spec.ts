import type { Field } from 'payload';

import { anyone } from '@/lib/access/anyone';

import { Testimonials } from './Testimonials';

const fieldNamed = (name: string): Field | undefined =>
  Testimonials.fields.find((field) => 'name' in field && field.name === name);

describe('Testimonials collection', () => {
  it('is public to read', () => {
    expect(Testimonials.access?.read).toBe(anyone);
  });

  it('requires the quote and who said it', () => {
    expect([fieldNamed('quote'), fieldNamed('author')]).toMatchObject([
      { type: 'textarea', required: true },
      { type: 'text', required: true },
    ]);
  });

  it('revalidates on change and delete', () => {
    expect([Testimonials.hooks?.afterChange?.length, Testimonials.hooks?.afterDelete?.length]).toEqual([1, 1]);
  });
});

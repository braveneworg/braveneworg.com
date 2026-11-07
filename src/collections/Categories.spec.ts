import { anyone } from '@/lib/access/anyone';

import { Categories } from './Categories';

describe('Categories collection', () => {
  it('is public to read', () => {
    expect(Categories.access?.read).toBe(anyone);
  });

  it('has a title and a slug', () => {
    expect(Categories.fields.map((field) => ('name' in field ? field.name : ''))).toEqual(['title', 'slug']);
  });
});

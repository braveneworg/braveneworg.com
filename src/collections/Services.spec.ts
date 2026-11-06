import type { Field } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';

import { Services } from './Services';

const fieldNamed = (name: string): Field | undefined =>
  Services.fields.find((field) => 'name' in field && field.name === name);

describe('Services collection', () => {
  it('is public to read and admin-only to change', () => {
    expect(Services.access).toEqual({
      read: anyone,
      create: authenticated,
      update: authenticated,
      delete: authenticated,
    });
  });

  it('requires a displayed price and a timeline', () => {
    expect([fieldNamed('price'), fieldNamed('timeline')]).toMatchObject([
      { type: 'text', required: true },
      { type: 'text', required: true },
    ]);
  });

  it('lists what is included and any priced tiers', () => {
    expect([fieldNamed('included')?.type, fieldNamed('tiers')?.type]).toEqual(['array', 'array']);
  });

  it('sorts by its order field', () => {
    expect(Services.defaultSort).toBe('order');
  });

  it('revalidates on change and delete', () => {
    expect([Services.hooks?.afterChange?.length, Services.hooks?.afterDelete?.length]).toEqual([1, 1]);
  });
});

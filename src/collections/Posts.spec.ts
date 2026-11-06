import type { Field } from 'payload';

import { authenticatedOrPublished } from '@/lib/access/authenticatedOrPublished';

import { Posts } from './Posts';

const fieldNamed = (name: string): Field | undefined =>
  Posts.fields.find((field) => 'name' in field && field.name === name);

describe('Posts collection', () => {
  it('is readable by visitors only once published', () => {
    expect(Posts.access?.read).toBe(authenticatedOrPublished);
  });

  it('autosaves drafts every 375 ms for live preview', () => {
    expect(Posts.versions).toEqual({ drafts: { autosave: { interval: 375 } } });
  });

  it('has rich-text content, a publish date and categories', () => {
    expect([fieldNamed('content'), fieldNamed('publishedAt'), fieldNamed('categories')]).toMatchObject([
      { type: 'richText', required: true },
      { type: 'date' },
      { type: 'relationship', relationTo: 'categories', hasMany: true },
    ]);
  });

  it('lists newest first', () => {
    expect(Posts.defaultSort).toBe('-publishedAt');
  });

  it('wires live preview and the Preview button', () => {
    expect([typeof Posts.admin?.livePreview?.url, typeof Posts.admin?.preview]).toEqual(['function', 'function']);
  });
});

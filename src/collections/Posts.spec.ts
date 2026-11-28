/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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

  // A post written before the field existed has no name stored, and Payload reads the default for it.
  it('names who wrote the post: Michaux Kelley until the owner enters someone else', () => {
    expect(fieldNamed('author')).toMatchObject({
      type: 'text',
      required: true,
      defaultValue: 'Michaux Kelley',
      admin: { position: 'sidebar' },
    });
  });

  it('lists newest first', () => {
    expect(Posts.defaultSort).toBe('-publishedAt');
  });

  it('wires live preview and the Preview button', () => {
    expect([typeof Posts.admin?.livePreview?.url, typeof Posts.admin?.preview]).toEqual(['function', 'function']);
  });
});

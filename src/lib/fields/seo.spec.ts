/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Field } from 'payload';

import { seoFields } from './seo';

const DEFAULT_FIELDS: Field[] = [
  { name: 'overview', type: 'ui', admin: { components: { Field: 'overview' } } },
  { name: 'title', type: 'text' },
  { name: 'description', type: 'textarea' },
  { name: 'image', type: 'upload', relationTo: 'media' },
  { type: 'row', fields: [] },
];

const descriptionOf = (fields: Field[], name: string): unknown => {
  const admin = fields.find((field) => 'name' in field && field.name === name)?.admin;

  return admin === undefined ? undefined : Reflect.get(admin, 'description');
};

describe('seoFields', () => {
  it('explains where the meta title appears', () => {
    expect(descriptionOf(seoFields({ defaultFields: DEFAULT_FIELDS }), 'title')).toBe(
      'The headline Google shows for this page. Leave it empty to use the page title.'
    );
  });

  it('explains where the meta description appears', () => {
    expect(descriptionOf(seoFields({ defaultFields: DEFAULT_FIELDS }), 'description')).toBe(
      'The sentence under the headline in Google results. One or two plain sentences.'
    );
  });

  it('keeps every plugin field, in order', () => {
    const names = seoFields({ defaultFields: DEFAULT_FIELDS }).map((field) => ('name' in field ? field.name : ''));

    expect(names).toEqual(['overview', 'title', 'description', 'image', '']);
  });

  it('leaves fields it has nothing to say about unchanged', () => {
    expect(seoFields({ defaultFields: DEFAULT_FIELDS })[3]).toBe(DEFAULT_FIELDS[3]);
  });

  it('leaves unnamed layout fields unchanged', () => {
    expect(seoFields({ defaultFields: DEFAULT_FIELDS })[4]).toBe(DEFAULT_FIELDS[4]);
  });
});

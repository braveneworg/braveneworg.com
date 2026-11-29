/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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

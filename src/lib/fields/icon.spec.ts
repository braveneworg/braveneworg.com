/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { SelectField } from 'payload';

import { ICON_NAMES, iconField } from './icon';

describe('iconField', () => {
  it('is an optional select named icon by default', () => {
    expect(iconField()).toMatchObject({ name: 'icon', type: 'select', required: false });
  });

  it('offers every icon the site draws, by name', () => {
    expect(
      (iconField() as SelectField).options.map((option) => (typeof option === 'string' ? option : option.value))
    ).toEqual(ICON_NAMES);
  });

  it('takes a name and a description for the admin', () => {
    expect(iconField({ name: 'noteIcon', description: 'Before the note.' })).toMatchObject({
      name: 'noteIcon',
      admin: { description: 'Before the note.' },
    });
  });
});

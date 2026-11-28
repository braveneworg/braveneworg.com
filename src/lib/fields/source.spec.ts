/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { sourceField } from './source';

describe('sourceField', () => {
  it('is the group a lead keeps where it came from in', () => {
    const { name, type } = sourceField();

    expect({ name, type }).toEqual({ name: 'source', type: 'group' });
  });

  // Filled in by the form's action from the landing URL, never by hand.
  it('holds the five UTM parameters and the referrer, each read-only text', () => {
    expect(sourceField().fields.map(({ name, type, admin }) => [name, type, admin?.readOnly])).toEqual([
      ['utm_source', 'text', true],
      ['utm_medium', 'text', true],
      ['utm_campaign', 'text', true],
      ['utm_term', 'text', true],
      ['utm_content', 'text', true],
      ['referrer', 'text', true],
    ]);
  });
});

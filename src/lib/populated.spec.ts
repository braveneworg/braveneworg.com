/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { populated } from './populated';

interface Doc {
  id: string;
  title: string;
}

describe('populated', () => {
  it('keeps documents the read populated and drops bare ids', () => {
    const launch = { id: '1', title: 'Launch Site' };

    expect(populated<Doc>([launch, '2'])).toEqual([launch]);
  });

  it('treats a missing relationship as empty', () => {
    expect([populated<Doc>(null), populated<Doc>(undefined)]).toEqual([[], []]);
  });
});

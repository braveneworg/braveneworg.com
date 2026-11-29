/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { formatDate } from './format-date';

describe('formatDate', () => {
  it('writes a date the way an owner would read it', () => {
    expect(formatDate('2026-11-05T15:00:00.000Z')).toBe('November 5, 2026');
  });

  // Dates are shown in the business's own time zone, not the server's.
  it('uses Eastern time, so a late-evening post keeps its local date', () => {
    expect(formatDate('2026-11-06T02:30:00.000Z')).toBe('November 5, 2026');
  });
});

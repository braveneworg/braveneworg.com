/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { businessDay, dayAfter, isoOfDay } from './business-day';

describe('businessDay', () => {
  it('reads a moment as the calendar day it falls on in Wake Forest', () => {
    expect(businessDay('2026-11-22T20:00:00.000Z')).toBe('2026-11-22');
  });

  // 03:30 UTC on the 23rd is 10:30 in the evening of the 22nd on the US east coast.
  it('keeps an evening on the day it belongs to, whatever the server calls it', () => {
    expect(businessDay('2026-11-23T03:30:00.000Z')).toBe('2026-11-22');
  });

  it('reads a Date as it reads the same moment written out', () => {
    expect(businessDay(new Date('2026-07-04T16:00:00.000Z'))).toBe('2026-07-04');
  });
});

describe('dayAfter', () => {
  it('counts whole days on from a day', () => {
    expect(dayAfter('2026-11-22', 7)).toBe('2026-11-29');
  });

  it('carries over the end of a month and of a year', () => {
    expect(dayAfter('2026-12-28', 7)).toBe('2027-01-04');
  });

  // The clocks go back on 2026-11-01: a day there is 25 hours long.
  it('is not thrown by the day the clocks change', () => {
    expect(dayAfter('2026-10-29', 7)).toBe('2026-11-05');
  });
});

describe('isoOfDay', () => {
  // Noon UTC: what the admin's day picker stores, and the same day in every US time zone.
  it('writes a day as the moment the admin stores for it', () => {
    expect(isoOfDay('2026-11-29')).toBe('2026-11-29T12:00:00.000Z');
  });

  it('gives back the day it was made from', () => {
    expect(businessDay(isoOfDay('2026-03-08'))).toBe('2026-03-08');
  });
});

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { BUSINESS_TIME_ZONE } from '@/lib/format-date';

/**
 * Calendar days as the business counts them: in Wake Forest's time zone,
 * wherever the server runs. A day is written `YYYY-MM-DD`. An invoice is due
 * on a day and overdue once that day has passed, so both are worked out on
 * days, never on the hour a document happened to be sent.
 */

// `en-CA` writes a date as `YYYY-MM-DD`.
const DAY_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The calendar day a moment falls on in the business's time zone. */
export const businessDay = (moment: Date | string): string => DAY_FORMAT.format(new Date(moment));

/** Noon UTC is the same calendar day in every US time zone, and what the admin's day picker stores. */
const NOON_UTC = 'T12:00:00.000Z';

const DAY_LENGTH = 'YYYY-MM-DD'.length;

/** A day as the moment the admin stores for it. */
export const isoOfDay = (day: string): string => `${day}${NOON_UTC}`;

/** The day `days` whole days after `day`. Counted in UTC from noon, so a 23- or 25-hour day never moves it. */
export const dayAfter = (day: string, days: number): string => {
  const moment = new Date(isoOfDay(day));

  moment.setUTCDate(moment.getUTCDate() + days);

  return moment.toISOString().slice(0, DAY_LENGTH);
};

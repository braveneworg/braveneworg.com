/** The business is in Wake Forest; dates read in its time zone wherever the server runs. */
export const BUSINESS_TIME_ZONE = 'America/New_York';

const DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeZone: BUSINESS_TIME_ZONE,
});

/** `"2026-11-05T15:00:00.000Z"` → `"November 5, 2026"`. */
export const formatDate = (isoDate: string): string => DATE_FORMAT.format(new Date(isoDate));

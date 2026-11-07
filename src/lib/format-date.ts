// The business is in Wake Forest; dates read in its time zone wherever the
// server runs.
const DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeZone: 'America/New_York',
});

/** `"2026-11-05T15:00:00.000Z"` → `"November 5, 2026"`. */
export const formatDate = (isoDate: string): string => DATE_FORMAT.format(new Date(isoDate));

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * What `pnpm list:promo-codes` reads and prints: the promo codes that are
 * switched on, each with the standing the admin shows. Pure but for the one
 * `find` on the Payload instance it is handed, so the entry script owns the
 * connection and this module imports nothing from `src/`.
 */
import type { Payload } from 'payload';

/** What the listing prints of a promo code: a subset of the `promo-codes` document. */
export interface ListedPromoCode {
  code: string;
  standing?: string | null;
  offered?: boolean | null;
  note?: string | null;
}

/**
 * Every active code, in code order, so the prefixes (and with them the
 * discounts) sit together. An available code is an active one: a code never
 * runs out, and the admin's switch is the only way it ends. The read leaves
 * the standing's count on, unlike the site's own reads: one count of audit
 * requests per code is what the listing is for.
 */
export const findAvailablePromoCodes = async (payload: Payload): Promise<ListedPromoCode[]> => {
  const { docs } = await payload.find({
    collection: 'promo-codes',
    where: { active: { equals: true } },
    sort: 'code',
    pagination: false,
    depth: 0,
    overrideAccess: true,
  });

  return docs;
};

/** One line of the table, as text. The headings are a row too. */
interface Row {
  code: string;
  standing: string;
  offered: string;
  note: string;
}

const HEADINGS: Row = { code: 'CODE', standing: 'STANDING', offered: 'OFFERED', note: 'NOTE' };
const COLUMN_GAP = '  ';
const OFFERED_MARK = 'yes';
const NONE_AVAILABLE = 'No available promo codes. Switch one on in /admin → Promo codes.';

/** A note is a textarea in the admin; the table gives it one line. */
const onOneLine = (note: string): string => note.trim().split(/\s+/).join(' ');

const toRow = ({ code, standing, offered, note }: ListedPromoCode): Row => ({
  code,
  standing: standing ?? '',
  offered: offered ? OFFERED_MARK : '',
  note: onOneLine(note ?? ''),
});

const widthOf = (cells: string[]): number => Math.max(...cells.map((cell) => cell.length));

/**
 * The listing as the terminal shows it: a count, then one line per code under
 * a heading row, columns padded to their widest cell. The note comes last and
 * unpadded, and no line ends in a space.
 */
export const formatPromoCodeListing = (codes: readonly ListedPromoCode[]): string => {
  if (codes.length === 0) {
    return NONE_AVAILABLE;
  }

  const rows = [HEADINGS, ...codes.map(toRow)];
  const codeWidth = widthOf(rows.map(({ code }) => code));
  const standingWidth = widthOf(rows.map(({ standing }) => standing));
  const offeredWidth = widthOf(rows.map(({ offered }) => offered));

  const lines = rows.map(({ code, standing, offered, note }) =>
    [code.padEnd(codeWidth), standing.padEnd(standingWidth), offered.padEnd(offeredWidth), note]
      .join(COLUMN_GAP)
      .trimEnd()
  );
  const count = `${codes.length} available promo ${codes.length === 1 ? 'code' : 'codes'}`;

  return [count, '', ...lines].join('\n');
};

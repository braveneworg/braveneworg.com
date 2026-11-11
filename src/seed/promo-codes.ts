import type { RequiredDataFromCollectionSlug } from 'payload';

import { tieredLadder } from '@/lib/promo-code';

export type PromoCodeSeed = RequiredDataFromCollectionSlug<'promo-codes'>;

/** Where the codes are listed for the owner; the seed spec checks the two agree. */
export const PROMO_CODE_DOCS = {
  tiered: 'docs/promo-codes-tiered.md',
  flat: 'docs/promo-codes-flat.md',
} as const;

const NOTE = 'Seeded 2026-11-11. Listed in docs/promo-codes-tiered.md and docs/promo-codes-flat.md.';

/** The ten tiered codes: each runs its own 3 x 33%, 3 x 20%, 3 x 15% ladder, then stays at 15%. */
export const TIERED_CODES = [
  '***REMOVED***',
  '***REMOVED***',
  '***REMOVED***',
  '***REMOVED***',
  '***REMOVED***',
  '***REMOVED***',
  '***REMOVED***',
  '***REMOVED***',
  '***REMOVED***',
  '***REMOVED***',
] as const;

/** Ten codes per flat discount, each list under its percent: FF 50%, TH 33%, TW 20%, FT 15%. */
export const FLAT_CODES = [
  {
    percent: 50,
    codes: [
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
    ],
  },
  {
    percent: 33,
    codes: [
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
    ],
  },
  {
    percent: 20,
    codes: [
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
    ],
  },
  {
    percent: 15,
    codes: [
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
      '***REMOVED***',
    ],
  },
] as const;

/**
 * Launch copy, not seeded content: the seed creates a code once and never
 * touches it again, so switching one off, offering one or editing a ladder
 * in the admin survives every re-seed (`CONTEXT.md`, "Launch copy"). The
 * fifty codes were drawn once, on 2026-11-11, and are fixed here and in the
 * two docs files. No code is offered on the site until the owner flags one.
 */
export const promoCodeSeeds: PromoCodeSeed[] = [
  ...TIERED_CODES.map((code) => ({ code, ladder: tieredLadder(), active: true, offered: false, note: NOTE })),
  ...FLAT_CODES.flatMap(({ percent, codes }) =>
    codes.map((code) => ({ code, ladder: [{ redemptions: 1, percent }], active: true, offered: false, note: NOTE }))
  ),
];

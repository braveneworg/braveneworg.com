import type { RequiredDataFromCollectionSlug } from 'payload';

import { tieredLadder } from '@/lib/promo-code';

export type PromoCodeSeed = RequiredDataFromCollectionSlug<'promo-codes'>;

/** Where the codes are listed for the owner; the seed spec checks the two agree. */
export const PROMO_CODE_DOCS = {
  tiered: 'docs/promo-codes-tiered.md',
  flat: 'docs/promo-codes-flat.md',
} as const;

/** The day the first fifty codes were drawn. */
const LAUNCH = '2026-11-11';

/** What the admin and `pnpm list:promo-codes` show of where a code came from. */
const noteFor = (drawn: string): string =>
  `Seeded ${drawn}. Listed in docs/promo-codes-tiered.md and docs/promo-codes-flat.md.`;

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

/**
 * The flat codes, each list under its percent and the day it was drawn: FF
 * 50%, TH 33%, TW 20%, FT 15%. Ten per discount at launch, and thirty more
 * at 50% that the owner asked for on 2026-11-28. The docs list them in this
 * order.
 */
export const FLAT_CODES = [
  {
    percent: 50,
    drawn: LAUNCH,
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
    percent: 50,
    drawn: '2026-11-28',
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
    drawn: LAUNCH,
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
    drawn: LAUNCH,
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
    drawn: LAUNCH,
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
 * in the admin survives every re-seed (`CONTEXT.md`, "Launch copy"). Each
 * code was drawn once, on the day its note names, and is fixed here and in
 * the two docs files: a re-seed creates the ones a database lacks. No code
 * is offered on the site until the owner flags one.
 */
export const promoCodeSeeds: PromoCodeSeed[] = [
  ...TIERED_CODES.map((code) => ({
    code,
    ladder: tieredLadder(),
    active: true,
    offered: false,
    note: noteFor(LAUNCH),
  })),
  ...FLAT_CODES.flatMap(({ percent, drawn, codes }) =>
    codes.map((code) => ({
      code,
      ladder: [{ redemptions: 1, percent }],
      active: true,
      offered: false,
      note: noteFor(drawn),
    }))
  ),
];

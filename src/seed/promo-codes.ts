import type { RequiredDataFromCollectionSlug } from 'payload';

import {
  isPromoCode,
  type LadderStep,
  PROMO_CODE_PREFIXES,
  type PromoCodePrefix,
  tieredLadder,
} from '@/lib/promo-code';

export type PromoCodeSeed = RequiredDataFromCollectionSlug<'promo-codes'>;

/**
 * One of the owner's lists of codes: a file's name and its text. The lists
 * are no part of this repository, which is public: a code that works on the
 * site is a secret. `scripts/seed.ts` reads them from the folder
 * `PROMO_CODES_DIR` names and hands them here.
 */
export interface PromoCodeList {
  file: string;
  text: string;
}

/** A code as a list writes it: seven capitals between backticks, as in a Markdown table. */
const LISTED_CODE = /`([A-Z]{7})`/g;

const PREFIX_LENGTH = 2;

/**
 * The codes a list names, in its order. Seven capitals between backticks
 * that are no code (an `O`, a prefix no discount has) stop the seed: a typo
 * would otherwise be a code nobody can redeem, or one that is silently
 * missing.
 */
export const codesIn = ({ file, text }: PromoCodeList): string[] =>
  [...text.matchAll(LISTED_CODE)].map(([, code = '']) => {
    if (!isPromoCode(code)) {
      throw new Error(`${code} in ${file} is not a promo code`);
    }

    return code;
  });

/** The ladder a code's prefix stands for: the tiered one for EA, one step at the prefix's percent for the rest. */
const ladderFor = (code: string): LadderStep[] => {
  const kind = PROMO_CODE_PREFIXES[code.slice(0, PREFIX_LENGTH) as PromoCodePrefix];

  return kind === 'tiered' ? tieredLadder() : [{ redemptions: 1, percent: kind }];
};

/**
 * What the seed creates for the owner's lists: every code switched on, none
 * offered on the site until the owner flags one, and a note of the day and
 * the list. A code two lists name is seeded once, under the first.
 *
 * Launch copy, not seeded content: the seed creates a code once and never
 * touches it again, so switching one off, offering one or editing a ladder
 * in the admin survives every re-seed (`CONTEXT.md`, "Launch copy").
 */
export const promoCodeSeedsFrom = (lists: readonly PromoCodeList[], seededOn: string): PromoCodeSeed[] => {
  const seeds = new Map<string, PromoCodeSeed>();

  for (const list of lists) {
    for (const code of codesIn(list)) {
      if (!seeds.has(code)) {
        seeds.set(code, {
          code,
          ladder: ladderFor(code),
          active: true,
          offered: false,
          note: `Seeded ${seededOn}. Listed in ${list.file}.`,
        });
      }
    }
  }

  return [...seeds.values()];
};

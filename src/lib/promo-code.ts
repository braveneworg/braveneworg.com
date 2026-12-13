/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * What a promo code is, as both the browser and the server read it: its
 * outline, and the ladder that gives a redemption its percent. Pure functions
 * only; the collection, the repository and the Stripe coupon are elsewhere.
 * The words are the glossary's (`GLOSSARY.md`, "Promo code", "Ladder",
 * "Redemption").
 *
 * The repository is public, so the outline is all the site knows of a code:
 * capitals and digits, six to 32 of them. Which prefixes and letters make a
 * code, and what each gives, are the owner's: they are set where the seed
 * runs (`PROMO_CODE_SHAPES`, read by `src/seed/promo-code-shapes.ts`) and
 * reach neither this file nor the browser. Whether a code exists is the
 * database's to say.
 */

export const PROMO_CODE_MIN_LENGTH = 6;

export const PROMO_CODE_MAX_LENGTH = 32;

/** Capitals and digits, `PROMO_CODE_MIN_LENGTH` to `PROMO_CODE_MAX_LENGTH` of them; written out, since the linter refuses a built pattern. */
const PROMO_CODE_OUTLINE = /^[A-Z0-9]{6,32}$/;

/** The spaces and dashes a person types between groups. */
const GROUP_SEPARATORS = /[\s\-\u2013\u2014]/g;

/** `"ff-kwt mc"` → `"FFKWTMC"`: what the input tolerates, so a code survives being read aloud. */
export const normalisePromoCode = (input: string): string => input.replace(GROUP_SEPARATORS, '').toUpperCase();

/**
 * Whether a normalised string could be a code at all. Says nothing about
 * whether the code exists: it only keeps a string that could never be one
 * from being looked up.
 */
export const looksLikePromoCode = (code: string): boolean => PROMO_CODE_OUTLINE.test(code);

/** One step of a ladder: this many redemptions at this percent. */
export interface LadderStep {
  redemptions: number;
  percent: number;
}

export type Ladder = readonly LadderStep[];

const EMPTY_LADDER = 'A promo code needs at least one step';

/** The step the next redemption lands on, with its index, or the last step once the ladder is used up. */
const stepAfter = (ladder: Ladder, redemptions: number): [number, LadderStep] => {
  const [first] = ladder;

  if (first === undefined) {
    throw new Error(EMPTY_LADDER);
  }

  let remaining = redemptions;
  let current: [number, LadderStep] = [0, first];

  for (const [index, step] of ladder.entries()) {
    current = [index, step];

    if (remaining < step.redemptions) {
      return current;
    }

    remaining -= step.redemptions;
  }

  return current;
};

/**
 * The percent the next redemption gets, given how many the code has had.
 * After the last step the code stays at that step's percent: a code never
 * runs out, and the admin's on/off switch is the only way it ends.
 */
export const percentAfter = (ladder: Ladder, redemptions: number): number => stepAfter(ladder, redemptions)[1].percent;

/** The step number, from 1, the next redemption lands on; for the admin's "standing". */
export const stepOf = (ladder: Ladder, redemptions: number): number => stepAfter(ladder, redemptions)[0] + 1;

const CENTS = 100;

/**
 * The price after the discount, in dollars with cents. Stripe takes
 * `percent_off` from the line in cents and rounds the discount to a cent, so
 * this does the same and the site's number matches the receipt.
 */
export const discountedAmount = (amount: number, percent: number): number => {
  const cents = Math.round(amount * CENTS);
  const discount = Math.round((cents * percent) / CENTS);

  return (cents - discount) / CENTS;
};

/** The promo code a request was stored with, as the emails, the pay page and Checkout name it. */
export interface StoredPromo {
  code: string;
  percent: number;
}

/** What an audit request's `promo` group holds, as Payload types it. */
interface PromoGroup {
  code?: string | null;
  percent?: number | null;
}

/** The Redemption fixed on a request, or `undefined` for a request stored without a code. */
export const storedPromo = ({ promo }: { promo?: PromoGroup | null }): StoredPromo | undefined =>
  promo?.code && promo.percent ? { code: promo.code, percent: promo.percent } : undefined;

/**
 * What a promo code is, as both the browser and the server read it: its
 * shape, and the ladder that gives a redemption its percent. Pure functions
 * only; the collection, the repository and the Stripe coupon are elsewhere.
 * The words are the glossary's (`CONTEXT.md`, "Promo code", "Ladder",
 * "Redemption").
 */

/** The consonants that look like no other letter or digit, on a phone screen or read aloud. */
export const PROMO_CODE_LETTERS = 'CDFHJKMNPRTVWX';

/**
 * The first two unambiguous letters of the discount: FF for fifty, TH for
 * thirty-three, TW for twenty, FT for fifteen (FF was taken), EA for the
 * tiered "early" code.
 */
export const PROMO_CODE_PREFIXES = { EA: 'tiered', FF: 50, TH: 33, TW: 20, FT: 15 } as const;

export type PromoCodePrefix = keyof typeof PROMO_CODE_PREFIXES;

const PREFIX_LENGTH = 2;
const BODY_LENGTH = 5;

export const PROMO_CODE_LENGTH = PREFIX_LENGTH + BODY_LENGTH;

/** A prefix from `PROMO_CODE_PREFIXES` and five of `PROMO_CODE_LETTERS`; written out, since the linter refuses a built pattern. */
const PROMO_CODE_SHAPE = /^(EA|FF|TH|TW|FT)[CDFHJKMNPRTVWX]{5}$/;

/** The spaces and dashes a person types between groups. A digit stays, so a `0` for an `O` is still refused. */
const GROUP_SEPARATORS = /[\s\-\u2013\u2014]/g;

/** `"ff-kwt mc"` → `"FFKWTMC"`: what the input tolerates, so a code survives being read aloud. */
export const normalisePromoCode = (input: string): string => input.replace(GROUP_SEPARATORS, '').toUpperCase();

/** Whether a normalised string has the shape of a code. Says nothing about whether the code exists. */
export const isPromoCode = (code: string): boolean => PROMO_CODE_SHAPE.test(code);

/** One step of a ladder: this many redemptions at this percent. */
export interface LadderStep {
  redemptions: number;
  percent: number;
}

export type Ladder = readonly LadderStep[];

/** The tiered ladder every EA code runs: three at 33%, three at 20%, three at 15%. */
export const tieredLadder = (): LadderStep[] => [
  { redemptions: 3, percent: 33 },
  { redemptions: 3, percent: 20 },
  { redemptions: 3, percent: 15 },
];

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

import type { StoredPromo } from '@/lib/promo-code';

/** `"$167.50"` → `"$167.50 with promo code EAKWTMC (33% off)"`: how the owner's paid email names a discount. */
export const withPromo = (price: string, promo: StoredPromo | undefined): string =>
  promo ? `${price} with promo code ${promo.code} (${promo.percent}% off)` : price;

import type { NamedPromo } from '@/lib/services/EmailService';

/** `"$167.50"` → `"$167.50 with promo code EAKWTMC (33% off)"`: how the request emails name a discount. */
export const withPromo = (price: string, promo: NamedPromo | undefined): string =>
  promo ? `${price} with promo code ${promo.code} (${promo.percent}% off)` : price;

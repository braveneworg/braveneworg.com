const whole = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const withCents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });

/** `250` → `"$250"`, `149.5` → `"$149.50"`: the way the site's own copy writes prices. */
export const formatUsd = (amount: number): string => (Number.isInteger(amount) ? whole : withCents).format(amount);

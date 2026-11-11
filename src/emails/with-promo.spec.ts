import { withPromo } from './with-promo';

describe('withPromo', () => {
  it('names the code and the percent after the price', () => {
    expect(withPromo('$167.50', { code: 'EAKWTMC', percent: 33 })).toBe('$167.50 with promo code EAKWTMC (33% off)');
  });

  it('is the price alone without a code', () => {
    expect(withPromo('$250', undefined)).toBe('$250');
  });
});

import { formatUsd } from './format-usd';

describe('formatUsd', () => {
  it('writes a whole-dollar price without cents, as the site does', () => {
    expect(formatUsd(250)).toBe('$250');
  });

  it('keeps cents when there are any', () => {
    expect(formatUsd(149.5)).toBe('$149.50');
  });

  it('groups thousands', () => {
    expect(formatUsd(4500)).toBe('$4,500');
  });
});

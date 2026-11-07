import { styleguideEnabled } from './styleguide';

describe('styleguideEnabled', () => {
  it.each(['development', 'test'])('is on in %s', (nodeEnv) => {
    expect(styleguideEnabled(nodeEnv)).toBe(true);
  });

  it('is off in production', () => {
    expect(styleguideEnabled('production')).toBe(false);
  });
});

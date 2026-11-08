import { isActivePath } from './active-path';

describe('isActivePath', () => {
  it('matches the page itself', () => {
    expect(isActivePath('/work', '/work')).toBe(true);
  });

  // A case study under /work keeps Work lit, the way a reader thinks of the section.
  it('matches a page nested under the link', () => {
    expect(isActivePath('/work/north-carolina-pro-services', '/work')).toBe(true);
  });

  it('does not match a sibling that merely shares a prefix', () => {
    expect(isActivePath('/workshops', '/work')).toBe(false);
  });

  it('does not match another section', () => {
    expect(isActivePath('/about', '/work')).toBe(false);
  });

  // Every path is nested under the home page; only the home page itself lights a home link.
  it('matches the home link on the home page alone', () => {
    expect([isActivePath('/', '/'), isActivePath('/work', '/')]).toEqual([true, false]);
  });
});

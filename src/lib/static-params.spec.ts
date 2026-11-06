import { PLACEHOLDER_PARAM, staticParams } from './static-params';

describe('staticParams', () => {
  it('turns slugs into params for the route segment', () => {
    expect(staticParams('town', ['cary', 'apex'])).toEqual([{ town: 'cary' }, { town: 'apex' }]);
  });

  // Cache Components refuses an empty `generateStaticParams`; a collection with
  // no documents yet (no blog posts, or an unseeded database at build time)
  // returns one placeholder, which no document's slug can match, so the page
  // 404s on it.
  it('returns a single placeholder when there are no slugs', () => {
    expect(staticParams('slug', [])).toEqual([{ slug: PLACEHOLDER_PARAM }]);
  });

  it('uses a placeholder the slug formatter can never produce', () => {
    expect(PLACEHOLDER_PARAM).toMatch(/_/);
  });
});

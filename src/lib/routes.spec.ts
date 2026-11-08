import {
  auditPayPath,
  caseStudyPath,
  DEDICATED_PAGE_SLUGS,
  documentPath,
  HOME_SLUG,
  pagePath,
  postPath,
  servicePath,
  townPath,
} from './routes';

describe('routes', () => {
  it('serves the home page at the site root', () => {
    expect(pagePath(HOME_SLUG)).toBe('/');
  });

  it('serves every other CMS page at its slug', () => {
    expect(pagePath('privacy')).toBe('/privacy');
  });

  it('nests services, case studies, towns and posts under their sections', () => {
    expect([
      servicePath('launch-site'),
      caseStudyPath('north-carolina-pro-services'),
      townPath('wake-forest'),
      postPath('why-your-site-loses-customers'),
    ]).toEqual([
      '/services/launch-site',
      '/work/north-carolina-pro-services',
      '/web-design/wake-forest',
      '/blog/why-your-site-loses-customers',
    ]);
  });

  it('names the pages documents that have a route of their own', () => {
    expect([...DEDICATED_PAGE_SLUGS]).toEqual(['home', 'services', 'work', 'about', 'audit', 'contact']);
  });

  it.each([
    ['pages', 'home', '/'],
    ['case-studies', 'north-carolina-pro-services', '/work/north-carolina-pro-services'],
    ['towns', 'cary', '/web-design/cary'],
    ['posts', 'a-post', '/blog/a-post'],
    ['services', 'rebuild', '/services/rebuild'],
  ] as const)('finds the path of a %s document', (collection, slug, path) => {
    expect(documentPath(collection, slug)).toBe(path);
  });
});

describe('auditPayPath', () => {
  it('keys the pay page by the pay token', () => {
    expect(auditPayPath('abc')).toBe('/audit/pay/abc');
  });
});

import {
  auditPayPath,
  caseStudyPath,
  DEDICATED_PAGE_SLUGS,
  estimatePath,
  HOME_SLUG,
  invoicePath,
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
    expect([...DEDICATED_PAGE_SLUGS]).toEqual(['home', 'services', 'work', 'audit', 'quote', 'contact']);
  });
});

describe('auditPayPath', () => {
  it('keys the pay page by the pay token', () => {
    expect(auditPayPath('abc')).toBe('/audit/pay/abc');
  });
});

describe('invoicePath and estimatePath', () => {
  // Only the link the email carries opens a document's page: the token, never the number or the id.
  it('key each document’s page by its token', () => {
    expect([invoicePath('abc'), estimatePath('def')]).toEqual(['/invoice/abc', '/estimate/def']);
  });
});

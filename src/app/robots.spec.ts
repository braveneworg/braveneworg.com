import robots from './robots';

describe('robots', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');
  });

  it('lets crawlers in, but not into the admin, the API or the styleguide', () => {
    expect(robots().rules).toEqual({ userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/styleguide'] });
  });

  it('points at the sitemap', () => {
    expect(robots().sitemap).toBe('https://braveneworg.test/sitemap.xml');
  });
});

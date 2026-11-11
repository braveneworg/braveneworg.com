import type { Media } from '@/payload-types';

import { absoluteUrl, buildMetadata } from './metadata';

const IMAGE: Media = {
  id: 'm1',
  alt: 'The NCPS site on a phone',
  url: '/api/media/file/ncps.png',
  sizes: { og: { url: '/api/media/file/ncps-1200x630.png', width: 1200, height: 630 } },
  createdAt: '',
  updatedAt: '',
};

describe('absoluteUrl', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test/');
  });

  it('prefixes a path with the server URL, without doubling the slash', () => {
    expect(absoluteUrl('/services')).toBe('https://braveneworg.test/services');
  });

  it('gives the site root for /', () => {
    expect(absoluteUrl('/')).toBe('https://braveneworg.test/');
  });
});

describe('buildMetadata', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');
  });

  it('uses the plugin-seo title and description when the editor set them', () => {
    expect(
      buildMetadata({
        meta: { title: 'SEO title', description: 'SEO description' },
        title: 'Page title',
        description: 'Page description',
        path: '/services',
      })
    ).toMatchObject({ title: 'SEO title', description: 'SEO description' });
  });

  it('falls back to the page title and description', () => {
    expect(
      buildMetadata({
        meta: { title: '', description: null },
        title: 'Rebuild',
        description: 'Everything in Launch',
        path: '/x',
      })
    ).toMatchObject({ title: 'Rebuild', description: 'Everything in Launch' });
  });

  it('sets the canonical URL from NEXT_PUBLIC_SERVER_URL', () => {
    expect(buildMetadata({ title: 'Rebuild', path: '/services/rebuild' }).alternates).toEqual({
      canonical: 'https://braveneworg.test/services/rebuild',
    });
  });

  it('describes the page for social cards', () => {
    expect(
      buildMetadata({ title: 'Rebuild', description: 'Everything in Launch', path: '/services/rebuild' }).openGraph
    ).toEqual({
      title: 'Rebuild',
      description: 'Everything in Launch',
      url: 'https://braveneworg.test/services/rebuild',
      siteName: 'Brave New Org, LLC',
      type: 'website',
      locale: 'en_US',
    });
  });

  it("uses the meta image's og size for the social card", () => {
    expect(buildMetadata({ meta: { image: IMAGE }, title: 'Work', path: '/work' }).openGraph).toMatchObject({
      images: [{ url: '/api/media/file/ncps-1200x630.png', width: 1200, height: 630, alt: 'The NCPS site on a phone' }],
    });
  });

  it('falls back to the original upload when the og size is missing', () => {
    expect(
      buildMetadata({ meta: { image: { ...IMAGE, sizes: {} } }, title: 'Work', path: '/work' }).openGraph
    ).toMatchObject({ images: [{ url: '/api/media/file/ncps.png' }] });
  });

  it('uses the original upload as it is when it has no dimensions', () => {
    expect(
      buildMetadata({
        meta: { image: { ...IMAGE, sizes: undefined, url: null, width: null, height: null } },
        title: 'Work',
        path: '/work',
      }).openGraph
    ).toMatchObject({ images: [{ url: '', width: undefined, height: undefined }] });
  });

  it('ignores a meta image the read did not populate', () => {
    expect(buildMetadata({ meta: { image: 'm1' }, title: 'Work', path: '/work' }).openGraph).not.toHaveProperty(
      'images'
    );
  });

  it('marks articles as articles', () => {
    expect(buildMetadata({ title: 'Post', path: '/blog/post', type: 'article' }).openGraph).toMatchObject({
      type: 'article',
    });
  });

  it('can set a title that skips the site-name template', () => {
    expect(buildMetadata({ title: { absolute: 'Brave New Org, LLC' }, path: '/' }).title).toEqual({
      absolute: 'Brave New Org, LLC',
    });
  });
});

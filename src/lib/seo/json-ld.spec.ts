/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { exampleServices, exampleTowns } from '@/components/blocks/example-docs';
import { examplePosts } from '@/components/blog/example-posts';
import { PLAN_PRICES } from '@/lib/price-tokens';
import type { Media, Post, Service, SiteSetting } from '@/payload-types';

import { article, breadcrumbList, faqPage, faqPageFromLayout, professionalService, service } from './json-ld';

const SETTINGS: SiteSetting = {
  id: 'site-settings',
  businessName: 'Brave New Org, LLC',
  description: 'Fast, mobile-first websites.',
  phone: '(919) 555-0100',
  email: 'hello@example.com',
  locality: 'Wake Forest',
  region: 'NC',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Wake+Forest%2C+NC',
};

const byslug = (slug: string): Service => exampleServices.find((candidate) => candidate.slug === slug) as Service;

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');
});

describe('professionalService', () => {
  it('describes the business from site settings and the towns it serves', () => {
    expect(professionalService(SETTINGS, exampleTowns.slice(0, 2), PLAN_PRICES)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      '@id': 'https://braveneworg.test/#business',
      name: 'Brave New Org, LLC',
      description: 'Fast, mobile-first websites.',
      url: 'https://braveneworg.test/',
      logo: 'https://braveneworg.test/imgs/bno.svg',
      image: 'https://braveneworg.test/imgs/bno.svg',
      priceRange: '$250–$14,000',
      telephone: '+19195550100',
      email: 'hello@example.com',
      address: { '@type': 'PostalAddress', addressLocality: 'Wake Forest', addressRegion: 'NC', addressCountry: 'US' },
      areaServed: [
        { '@type': 'City', name: 'Wake Forest' },
        { '@type': 'City', name: 'Raleigh' },
      ],
      hasMap: 'https://www.google.com/maps/search/?api=1&query=Wake+Forest%2C+NC',
    });
  });

  it('leaves the map out until the owner sets one', () => {
    expect(professionalService({ ...SETTINGS, mapsUrl: null }, [], PLAN_PRICES)).not.toHaveProperty('hasMap');
  });

  // The range a visitor can read off the packages: the audit to the largest site. A monthly plan is not in it.
  it('gives the price range of the one-off packages as the owner has set them', () => {
    expect(
      professionalService(SETTINGS, [], { ...PLAN_PRICES, auditPrice: 300, growthSitePrice: 16000 })
    ).toHaveProperty('priceRange', '$300–$16,000');
  });

  it('gives no price range when no package has a price', () => {
    expect(professionalService(SETTINGS, [], {})).not.toHaveProperty('priceRange');
  });

  // `sameAs` tells a search engine which profiles elsewhere are this business.
  it("names the business's profiles elsewhere once the owner lists them", () => {
    const profiles = [{ url: 'https://www.linkedin.com/company/example' }, { url: 'https://g.page/example' }];

    expect(professionalService({ ...SETTINGS, profiles }, [], PLAN_PRICES)).toHaveProperty('sameAs', [
      'https://www.linkedin.com/company/example',
      'https://g.page/example',
    ]);
  });

  it('names no profiles until there are some', () => {
    expect(professionalService({ ...SETTINGS, profiles: [] }, [], PLAN_PRICES)).not.toHaveProperty('sameAs');
  });
});

describe('service', () => {
  it('describes a package with the lowest price it shows as an offer', () => {
    expect(service(byslug('launch-site'))).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: 'Launch Site',
      description: byslug('launch-site').summary,
      url: 'https://braveneworg.test/services/launch-site',
      provider: { '@id': 'https://braveneworg.test/#business' },
      offers: { '@type': 'Offer', price: 4500, priceCurrency: 'USD', description: 'from $4,500' },
    });
  });

  it('offers a plan with tiers at its lowest tier', () => {
    expect(service(byslug('care-plan'))).toHaveProperty('offers.price', 149);
  });

  it('leaves out the offer when the price names no dollar amount', () => {
    expect(service({ ...byslug('rebuild'), price: 'by proposal' })).not.toHaveProperty('offers');
  });
});

describe('article', () => {
  it('describes a post', () => {
    const post = examplePosts[0] as Post;

    expect(article({ ...post, updatedAt: '2026-11-06T10:00:00.000Z' })).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: 'Why your site loses customers on a phone',
      description: 'Sample excerpt.',
      datePublished: '2026-11-05T15:00:00.000Z',
      dateModified: '2026-11-06T10:00:00.000Z',
      url: 'https://braveneworg.test/blog/why-your-site-loses-customers-on-a-phone',
      mainEntityOfPage: 'https://braveneworg.test/blog/why-your-site-loses-customers-on-a-phone',
      // The person the page names under the date; the business publishes it.
      author: { '@type': 'Person', name: 'Sample Writer' },
      publisher: { '@id': 'https://braveneworg.test/#business' },
    });
  });

  it("pictures the article with the post's image, by an absolute URL", () => {
    const heroImage: Media = {
      id: 'm1',
      alt: 'A phone',
      url: '/api/media/file/phone.webp',
      createdAt: '',
      updatedAt: '',
    };

    expect(article({ ...(examplePosts[0] as Post), heroImage })).toHaveProperty(
      'image',
      'https://braveneworg.test/api/media/file/phone.webp'
    );
  });

  it('keeps the address of an image another host serves', () => {
    const heroImage: Media = {
      id: 'm1',
      alt: 'A phone',
      url: 'https://store.public.blob.vercel-storage.com/media/phone.webp',
      createdAt: '',
      updatedAt: '',
    };

    expect(article({ ...(examplePosts[0] as Post), heroImage })).toHaveProperty(
      'image',
      'https://store.public.blob.vercel-storage.com/media/phone.webp'
    );
  });

  it('has no image when the post has none', () => {
    expect(article(examplePosts[0] as Post)).not.toHaveProperty('image');
  });

  it('uses the publish date when the post was never updated', () => {
    expect(article({ ...(examplePosts[0] as Post), updatedAt: '' }).dateModified).toBe('2026-11-05T15:00:00.000Z');
  });
});

describe('faqPage', () => {
  it('turns question-and-answer pairs into FAQPage markup', () => {
    expect(faqPage([{ question: 'Who owns it?', answer: 'You do.' }])).toEqual({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        { '@type': 'Question', name: 'Who owns it?', acceptedAnswer: { '@type': 'Answer', text: 'You do.' } },
      ],
    });
  });
});

describe('faqPageFromLayout', () => {
  it('gathers the questions of every FAQ block in a layout', () => {
    expect(
      faqPageFromLayout([
        { blockType: 'hero', heading: 'Services' },
        { blockType: 'faq', heading: 'Questions', items: [{ question: 'Who owns it?', answer: 'You do.' }] },
        { blockType: 'faq', heading: 'More', items: [{ question: 'How long?', answer: '3 weeks.' }] },
      ])?.mainEntity.map(({ name }) => name)
    ).toEqual(['Who owns it?', 'How long?']);
  });

  it('is null for a layout without an FAQ', () => {
    expect(faqPageFromLayout([{ blockType: 'hero', heading: 'Home' }])).toBeNull();
  });
});

describe('breadcrumbList', () => {
  it('numbers the trail from home with absolute URLs', () => {
    expect(
      breadcrumbList([
        { name: 'Home', path: '/' },
        { name: 'Services', path: '/services' },
        { name: 'Rebuild', path: '/services/rebuild' },
      ])
    ).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://braveneworg.test/' },
        { '@type': 'ListItem', position: 2, name: 'Services', item: 'https://braveneworg.test/services' },
        { '@type': 'ListItem', position: 3, name: 'Rebuild', item: 'https://braveneworg.test/services/rebuild' },
      ],
    });
  });
});

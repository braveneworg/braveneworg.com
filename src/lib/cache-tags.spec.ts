/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { CaseStudies } from '@/collections/CaseStudies';
import { Categories } from '@/collections/Categories';
import { Media } from '@/collections/Media';
import { Pages } from '@/collections/Pages';
import { Posts } from '@/collections/Posts';
import { Services } from '@/collections/Services';
import { Testimonials } from '@/collections/Testimonials';
import { Towns } from '@/collections/Towns';
import { AuditCapacity } from '@/globals/AuditCapacity';
import { Footer } from '@/globals/Footer';
import { Header } from '@/globals/Header';
import { Pricing } from '@/globals/Pricing';
import { SiteSettings } from '@/globals/SiteSettings';

import { CACHE_TAGS } from './cache-tags';

describe('CACHE_TAGS', () => {
  // A tag that drifts from its slug still works, but nobody can find it: the
  // hooks and the repositories are only readable side by side when the tag IS
  // the slug.
  it('names every public collection by its slug', () => {
    expect({
      pages: CACHE_TAGS.pages,
      services: CACHE_TAGS.services,
      caseStudies: CACHE_TAGS.caseStudies,
      testimonials: CACHE_TAGS.testimonials,
      towns: CACHE_TAGS.towns,
      posts: CACHE_TAGS.posts,
      categories: CACHE_TAGS.categories,
      media: CACHE_TAGS.media,
    }).toEqual({
      pages: Pages.slug,
      services: Services.slug,
      caseStudies: CaseStudies.slug,
      testimonials: Testimonials.slug,
      towns: Towns.slug,
      posts: Posts.slug,
      categories: Categories.slug,
      media: Media.slug,
    });
  });

  it('names every global by its slug', () => {
    expect({
      siteSettings: CACHE_TAGS.siteSettings,
      header: CACHE_TAGS.header,
      footer: CACHE_TAGS.footer,
      pricing: CACHE_TAGS.pricing,
      auditCapacity: CACHE_TAGS.auditCapacity,
    }).toEqual({
      siteSettings: SiteSettings.slug,
      header: Header.slug,
      footer: Footer.slug,
      pricing: Pricing.slug,
      auditCapacity: AuditCapacity.slug,
    });
  });

  it('gives every collection and global its own tag', () => {
    const tags = Object.values(CACHE_TAGS);

    expect(new Set(tags).size).toBe(tags.length);
  });
});

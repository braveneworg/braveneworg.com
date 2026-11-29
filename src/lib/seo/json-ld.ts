/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { formatUsd } from '@/lib/format-usd';
import { lowestUsd } from '@/lib/lowest-usd';
import { toTelHref } from '@/lib/phone';
import type { Prices } from '@/lib/price-tokens';
import { postPath, servicePath } from '@/lib/routes';
import type { FaqBlock, Page, Post, Service, SiteSetting, Town } from '@/payload-types';

import { absoluteUrl } from './metadata';

/** One schema.org node, serialised by `src/components/seo/json-ld.tsx`. */
export interface JsonLdNode {
  '@context'?: 'https://schema.org';
  '@type': string;
  [property: string]: unknown;
}

const CONTEXT = 'https://schema.org' as const;

/** Every other node refers to the business by this id instead of repeating it. */
const businessRef = (): { '@id': string } => ({ '@id': absoluteUrl('/#business') });

/** The logo in the header, which is also the picture of the business until it has a photo of its own. */
const LOGO_PATH = '/imgs/bno.svg';

/**
 * `'$250–$14,000'`: the lowest and the highest price that is set among the
 * packages sold once, or nothing when none is. A plan paid by the month is
 * not part of the range a search result shows.
 */
const priceRange = ({
  auditPrice,
  launchSitePrice,
  rebuildPrice,
  growthSitePrice,
}: Prices): { priceRange?: string } => {
  const amounts = [auditPrice, launchSitePrice, rebuildPrice, growthSitePrice].filter(
    (amount) => typeof amount === 'number'
  );

  return amounts.length > 0
    ? { priceRange: `${formatUsd(Math.min(...amounts))}–${formatUsd(Math.max(...amounts))}` }
    : {};
};

/** The business's own pages elsewhere, as `sameAs`; nothing until the owner lists one. */
const sameAs = (profiles: SiteSetting['profiles']): { sameAs?: string[] } =>
  profiles && profiles.length > 0 ? { sameAs: profiles.map(({ url }) => url) } : {};

/** The business, on every page, from the site-settings global, the towns and the prices. */
export const professionalService = (
  settings: SiteSetting,
  towns: Pick<Town, 'name'>[],
  prices: Prices
): JsonLdNode => ({
  '@context': CONTEXT,
  '@type': 'ProfessionalService',
  ...businessRef(),
  name: settings.businessName,
  description: settings.description,
  url: absoluteUrl('/'),
  logo: absoluteUrl(LOGO_PATH),
  image: absoluteUrl(LOGO_PATH),
  ...priceRange(prices),
  telephone: toTelHref(settings.phone).replace('tel:', ''),
  email: settings.email,
  address: {
    '@type': 'PostalAddress',
    addressLocality: settings.locality,
    addressRegion: settings.region,
    addressCountry: 'US',
  },
  areaServed: towns.map(({ name }) => ({ '@type': 'City', name })),
  ...(settings.mapsUrl ? { hasMap: settings.mapsUrl } : {}),
  ...sameAs(settings.profiles),
});

/**
 * The offer is the lowest dollar amount in the price a visitor reads, so the
 * two can never disagree; a price that names none has no offer.
 */
export const service = ({ title, summary, slug, price }: Service): JsonLdNode => {
  const lowest = lowestUsd(price);

  return {
    '@context': CONTEXT,
    '@type': 'Service',
    name: title,
    description: summary,
    url: absoluteUrl(servicePath(slug)),
    provider: businessRef(),
    ...(lowest === null
      ? {}
      : { offers: { '@type': 'Offer', price: lowest, priceCurrency: 'USD', description: price } }),
  };
};

/** An upload's address as a search engine needs it: absolute, on this site unless another host serves it. */
const imageOf = (image: Post['heroImage']): { image?: string } => {
  const url = typeof image === 'object' && image !== null ? image.url : null;

  if (!url) {
    return {};
  }

  return { image: url.startsWith('/') ? absoluteUrl(url) : url };
};

/** The author is the person the page names under the date; the business is the publisher. */
export const article = ({ title, excerpt, publishedAt, updatedAt, slug, heroImage, author }: Post): JsonLdNode => ({
  '@context': CONTEXT,
  '@type': 'Article',
  headline: title,
  description: excerpt,
  datePublished: publishedAt,
  dateModified: updatedAt || publishedAt,
  url: absoluteUrl(postPath(slug)),
  mainEntityOfPage: absoluteUrl(postPath(slug)),
  ...imageOf(heroImage),
  author: { '@type': 'Person', name: author },
  publisher: businessRef(),
});

export const faqPage = (items: FaqBlock['items']): JsonLdNode => ({
  '@context': CONTEXT,
  '@type': 'FAQPage',
  mainEntity: items.map(({ question, answer }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
});

/** FAQPage markup for every FAQ block in a page layout, or `null` if it has none. */
export const faqPageFromLayout = (layout: Page['layout']): (JsonLdNode & { mainEntity: { name: string }[] }) | null => {
  const items = layout.flatMap((block) => (block.blockType === 'faq' ? block.items : []));

  return items.length > 0 ? (faqPage(items) as JsonLdNode & { mainEntity: { name: string }[] }) : null;
};

export interface Crumb {
  name: string;
  path: string;
}

export const breadcrumbList = (crumbs: Crumb[]): JsonLdNode => ({
  '@context': CONTEXT,
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map(({ name, path }, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name,
    item: absoluteUrl(path),
  })),
});

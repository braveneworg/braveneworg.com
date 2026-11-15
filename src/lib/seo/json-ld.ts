import { lowestUsd } from '@/lib/lowest-usd';
import { toTelHref } from '@/lib/phone';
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

/** The business, on every page, from the site-settings global and the towns. */
export const professionalService = (settings: SiteSetting, towns: Pick<Town, 'name'>[]): JsonLdNode => ({
  '@context': CONTEXT,
  '@type': 'ProfessionalService',
  ...businessRef(),
  name: settings.businessName,
  description: settings.description,
  url: absoluteUrl('/'),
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

export const article = ({ title, excerpt, publishedAt, updatedAt, slug }: Post): JsonLdNode => ({
  '@context': CONTEXT,
  '@type': 'Article',
  headline: title,
  description: excerpt,
  datePublished: publishedAt,
  dateModified: updatedAt || publishedAt,
  url: absoluteUrl(postPath(slug)),
  author: businessRef(),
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

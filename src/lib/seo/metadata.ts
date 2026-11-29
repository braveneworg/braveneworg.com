/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Metadata, ResolvingMetadata } from 'next';

import type { Media } from '@/payload-types';

/**
 * The business under its legal name, as titles, cards and feeds give it. The
 * header brand alone is the name without ", LLC" (`brand-link.tsx`);
 * `scripts/legal-name.spec.ts` pins both.
 */
export const SITE_NAME = 'Brave New Org, LLC';

/**
 * The title of the home page, and of any page with none of its own: the
 * name, then what the business does and where, which is what a search
 * result shows. An editor's SEO title on the home page takes its place.
 */
export const SITE_TITLE = `${SITE_NAME} | Web design in the Triangle, NC`;

/**
 * One sentence about the business. The layout's metadata states it, and the
 * seed hands the same sentence to Site settings, where the structured data
 * reads it and the owner edits it.
 */
export const SITE_DESCRIPTION = `${SITE_NAME} builds fast, mobile-first websites for local service businesses in the Triangle of NC and beyond.`;

const TRAILING_SLASHES = /\/+$/;

/** `"/services"` → `"https://www.braveneworg.com/services"`, from `NEXT_PUBLIC_SERVER_URL`. */
export const absoluteUrl = (path: string): string =>
  `${(process.env.NEXT_PUBLIC_SERVER_URL ?? '').replace(TRAILING_SLASHES, '')}${path}`;

/** The `meta` group `@payloadcms/plugin-seo` adds to each document. */
interface SeoMeta {
  title?: string | null;
  description?: string | null;
  image?: string | Media | null;
}

/** The cards a segment has resolved, in the shape `openGraph.images` takes them back. */
type SocialCards = NonNullable<Metadata['openGraph']>['images'];

interface MetadataInput {
  meta?: SeoMeta;
  /** Used when the editor left the meta title empty. */
  title: string | { absolute: string };
  description?: string | null;
  path: string;
  type?: 'website' | 'article';
  /** When an article was published, as `article:published_time`. */
  publishedTime?: string;
  /** When an article last changed, as `article:modified_time`. */
  modifiedTime?: string;
  /**
   * The parent's card (`parentCard`), for a route with no `opengraph-image`
   * of its own. A route that has one leaves this out: Next adds the route's
   * file only where `openGraph.images` is absent.
   */
  card?: SocialCards;
}

/**
 * The card the segments above a page resolved: the site's, from
 * `opengraph-image.png` beside the root layout. A page's `openGraph`
 * replaces its parent's whole, card included, so a page that states its own
 * and has no card file reads its parent's here and hands it to
 * `buildMetadata`.
 */
export const parentCard = async (parent: ResolvingMetadata): Promise<SocialCards> => (await parent).openGraph?.images;

interface SocialImage {
  url: string;
  width?: number;
  height?: number;
  alt: string;
}

/** The upload's 1200×630 `og` size when it has one, else the original file. */
const socialImage = ({ url, width, height, alt, sizes }: Media): SocialImage => {
  const og = sizes?.og;

  if (og?.url) {
    return { url: og.url, width: og.width ?? undefined, height: og.height ?? undefined, alt };
  }

  return { url: url ?? '', width: width ?? undefined, height: height ?? undefined, alt };
};

const hasCards = (card: SocialCards): boolean => (Array.isArray(card) ? card.length > 0 : Boolean(card));

/** The editor's image first, then the parent's card; with neither, no `images` at all. */
const socialImages = (image: SeoMeta['image'], card: SocialCards): { images?: SocialCards } => {
  if (typeof image === 'object' && image !== null) {
    return { images: [socialImage(image)] };
  }

  return hasCards(card) ? { images: card } : {};
};

/** `article:published_time` and `article:modified_time`, each only when its date is known. */
const articleTimes = ({
  publishedTime,
  modifiedTime,
}: Pick<MetadataInput, 'publishedTime' | 'modifiedTime'>): Pick<MetadataInput, 'publishedTime' | 'modifiedTime'> => ({
  ...(publishedTime ? { publishedTime } : {}),
  ...(modifiedTime ? { modifiedTime } : {}),
});

/**
 * A description as a search result shows it: one line. An editor can type
 * one on two lines in the admin, and an excerpt has paragraphs; the line
 * breaks stay in what is stored and never reach the tag.
 */
const onOneLine = (description: string | null | undefined): string =>
  (description ?? '').replaceAll(/\s+/g, ' ').trim();

/**
 * Page metadata from the plugin-seo fields, with the page's own title and
 * description as fallbacks, put on one line, and a canonical URL on
 * `NEXT_PUBLIC_SERVER_URL`.
 * Without a meta image, the card is the route's own `opengraph-image`, or
 * the parent's when the caller hands it in as `card`.
 */
export const buildMetadata = ({
  meta,
  title,
  description,
  path,
  type = 'website',
  publishedTime,
  modifiedTime,
  card,
}: MetadataInput): Metadata => {
  const pageTitle = meta?.title || title;
  const pageDescription = onOneLine(meta?.description || description) || undefined;
  const url = absoluteUrl(path);

  return {
    title: pageTitle,
    description: pageDescription,
    alternates: { canonical: url },
    openGraph: {
      title: typeof pageTitle === 'string' ? pageTitle : pageTitle.absolute,
      description: pageDescription,
      url,
      siteName: SITE_NAME,
      type,
      locale: 'en_US',
      ...articleTimes({ publishedTime, modifiedTime }),
      ...socialImages(meta?.image, card),
    },
  };
};

import type { Metadata } from 'next';

import type { Media } from '@/payload-types';

/**
 * The business under its legal name, as titles, cards and feeds give it. The
 * header brand alone is the name without ", LLC" (`brand-link.tsx`);
 * `scripts/legal-name.spec.ts` pins both.
 */
export const SITE_NAME = 'Brave New Org, LLC';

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

interface MetadataInput {
  meta?: SeoMeta;
  /** Used when the editor left the meta title empty. */
  title: string | { absolute: string };
  description?: string | null;
  path: string;
  type?: 'website' | 'article';
}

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

const socialImages = (image: SeoMeta['image']): { images?: SocialImage[] } =>
  typeof image === 'object' && image !== null ? { images: [socialImage(image)] } : {};

/**
 * Page metadata from the plugin-seo fields, with the page's own title and
 * description as fallbacks and a canonical URL on `NEXT_PUBLIC_SERVER_URL`.
 * Without a meta image, the route's `opengraph-image` supplies the card.
 */
export const buildMetadata = ({ meta, title, description, path, type = 'website' }: MetadataInput): Metadata => {
  const pageTitle = meta?.title || title;
  const pageDescription = meta?.description || description || undefined;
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
      ...socialImages(meta?.image),
    },
  };
};

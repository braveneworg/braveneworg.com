import type { CollectionConfig } from 'payload';

export type PreviewCollection = 'case-studies' | 'pages' | 'posts' | 'towns';

/**
 * `/api/preview` checks the secret, turns on draft mode and redirects to the
 * document's public path. The URL is built on the server and only shown inside
 * the logged-in admin.
 */
export const previewUrl = (collection: PreviewCollection, slug: null | string | undefined): string => {
  const params = new URLSearchParams({
    secret: process.env.PREVIEW_SECRET ?? '',
    collection,
    slug: slug ?? '',
  });

  return `${process.env.NEXT_PUBLIC_SERVER_URL ?? ''}/api/preview?${params.toString()}`;
};

const slugOf = (doc: Record<string, unknown> | undefined): string => (typeof doc?.slug === 'string' ? doc.slug : '');

/** The live preview pane and the Preview button, for one collection. */
export const draftPreview = (
  collection: PreviewCollection
): Pick<NonNullable<CollectionConfig['admin']>, 'livePreview' | 'preview'> => ({
  livePreview: { url: ({ data }) => previewUrl(collection, slugOf(data)) },
  preview: (doc) => previewUrl(collection, slugOf(doc)),
});

import Image from 'next/image';

import type { Media } from '@/payload-types';

interface MediaImageProps {
  media: Media;
  /** The `sizes` attribute: how wide the image renders at each breakpoint. */
  sizes: string;
  /** Above the fold: fetched eagerly and first. Next 16 deprecates its own `priority` prop for these two attributes. */
  priority?: boolean;
  className?: string;
}

/**
 * Uploads on disk come back absolute, because Payload builds their URLs from
 * `serverURL`. By path, the optimiser reads this site's own file instead of
 * fetching its public URL (which `next.config.ts` would not allow). Uploads on
 * the Vercel Blob CDN pass through as the remote URLs they are.
 */
const sitePath = (url: string): string => {
  const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL;

  return serverUrl && url.startsWith(`${serverUrl}/`) ? url.slice(serverUrl.length) : url;
};

/**
 * A Payload upload through `next/image`, with its stored alt text and size.
 * An upload with no file or no dimensions renders nothing rather than an image
 * that would shift the layout.
 */
export const MediaImage = ({
  media: { url, alt, width, height },
  sizes,
  priority = false,
  className,
}: MediaImageProps) =>
  url && width && height ? (
    <Image
      src={sitePath(url)}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      className={className}
    />
  ) : null;

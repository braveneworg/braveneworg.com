import Image from 'next/image';

import type { Media } from '@/payload-types';

interface MediaImageProps {
  media: Media;
  /** The `sizes` attribute: how wide the image renders at each breakpoint. */
  sizes: string;
  priority?: boolean;
  className?: string;
}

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
    <Image src={url} alt={alt} width={width} height={height} sizes={sizes} priority={priority} className={className} />
  ) : null;

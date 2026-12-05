/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
 *
 * An above-the-fold upload names itself in `src` by its own URL; the browser
 * still loads it from the optimiser's `srcset`. In development `next/image`
 * warns when the Largest Contentful Paint is a lazy image, and it finds that
 * image by the `src` it generated, keeping one record for each: the same
 * upload shown lazily further down the page (the hero's screenshot, again in
 * the case study teaser) wrote over the eager one's record and got it
 * reported. Its own `src` keeps an eager image out of that lookup.
 *
 * An above-the-fold upload is also decoded with the frame that shows it
 * (`decoding="sync"`). Next's default, `async`, lets the browser show the
 * frame first and the picture in a later one: on the Work page the first
 * screenshot had arrived and was still painted a frame after the page's
 * first, by which time Next's own script had started, and Lighthouse then
 * counts that script against the Largest Contentful Paint.
 */
export const MediaImage = ({
  media: { url, alt, width, height },
  sizes,
  priority = false,
  className,
}: MediaImageProps) => {
  if (!url || !width || !height) {
    return null;
  }

  const src = sitePath(url);

  return (
    <Image
      src={src}
      overrideSrc={priority ? src : undefined}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding={priority ? 'sync' : 'async'}
      className={className}
    />
  );
};

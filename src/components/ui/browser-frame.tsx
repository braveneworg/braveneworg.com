/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { MediaImage } from '@/components/media-image';
import { cn } from '@/lib/utils';
import type { Media } from '@/payload-types';

import { ImagePlaceholder } from './image-placeholder';

interface BrowserFrameProps {
  /** The screenshot, once there is one. An id alone is an unpopulated relation. */
  image?: Media | string | null;
  /** Holds the window until the screenshot arrives. With neither, nothing renders. */
  placeholder?: string | null;
  /** The `sizes` attribute: how wide the caller draws the window at each breakpoint. */
  sizes: string;
  /** Above the fold: fetched eagerly and first. */
  priority?: boolean;
  className?: string;
}

// A laptop's screen, near enough: the slot every desktop screenshot is cropped to, from its top.
const SLOT = 'aspect-[16/10]';

const DOTS = ['close', 'minimise', 'zoom'];

/**
 * A desktop screenshot in a browser window: a paper window bar with three
 * dots over the page, hairlined and lifted off the white with the phone's
 * shadow. The bar is drawn, never read. Where `PhoneFrame` shows a site in
 * the hand, this shows it on a desk.
 */
export function BrowserFrame({ image, placeholder, sizes, priority = false, className }: BrowserFrameProps) {
  const screenshot = typeof image === 'object' && image !== null ? image : null;

  if (!screenshot && !placeholder) {
    return null;
  }

  return (
    <div className={cn('border-line shadow-lift overflow-hidden rounded-lg border bg-white md:rounded-xl', className)}>
      <div
        aria-hidden="true"
        className="bg-paper border-line flex h-5 items-center gap-1 border-b px-2.5 md:h-7 md:gap-1.5 md:px-3.5"
      >
        {DOTS.map((dot) => (
          <span key={dot} className="bg-line-dashed size-1.5 rounded-full md:size-2" />
        ))}
      </div>
      {screenshot ? (
        <div className={SLOT}>
          <MediaImage
            media={screenshot}
            sizes={sizes}
            priority={priority}
            className="size-full object-cover object-top"
          />
        </div>
      ) : (
        // The window is the frame here, so the slot drops the placeholder's own dashes and corners.
        <ImagePlaceholder label={placeholder ?? ''} aspect="desktop" className="rounded-none border-0" />
      )}
    </div>
  );
}

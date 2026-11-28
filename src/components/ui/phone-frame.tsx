/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { MediaImage } from '@/components/media-image';
import { cn } from '@/lib/utils';
import type { Media } from '@/payload-types';

import { ImagePlaceholder } from './image-placeholder';

interface PhoneFrameProps {
  /** The screenshot, once the owner has uploaded one. An id alone is an unpopulated relation. */
  image?: Media | string | null;
  /** Holds the frame until the screenshot arrives. With neither, nothing renders. */
  placeholder?: string | null;
  /**
   * The screenshot's `sizes`, for a frame that is not shown at every width. The screenshot is eager, so the browser
   * fetches it even where the frame is hidden: a width of `1px` there has it take the optimiser's smallest file.
   */
  sizes?: string;
  className?: string;
}

// The design's phone frame: 280 × 560 with 36px corners, drawn for a navy band.
const FRAME = 'aspect-[1/2] w-70 rounded-[36px]';
const FRAME_SIZES = '280px';

/** A phone screenshot in the design's frame, or the dashed slot that holds its place. */
export function PhoneFrame({ image, placeholder, sizes = FRAME_SIZES, className }: PhoneFrameProps) {
  if (typeof image === 'object' && image !== null) {
    return (
      <div className={cn(FRAME, 'border-ink-line overflow-hidden border', className)}>
        <MediaImage media={image} sizes={sizes} priority className="size-full object-cover object-top" />
      </div>
    );
  }

  return placeholder ? (
    <ImagePlaceholder
      label={placeholder}
      aspect="phone"
      className={cn(FRAME, 'border-ink-line text-ink-soft bg-transparent p-5', className)}
    />
  ) : null;
}
